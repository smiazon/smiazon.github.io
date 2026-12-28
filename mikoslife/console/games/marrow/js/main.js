// MARROW SPRING: the flow of the game. Title, the climb, pause, the replays, the photograph at the top.
import { DEV } from './devsave.js';
import { Killcam } from '../../../shared/killcam.js';
import { World, ZONES, zoneIndexAt, regionAt, PX_PER_M, SUMMIT_H, HEART_H } from './level.js';
import { Player, MAX_LEAN, ECHO_DELAY, BONES, BONE_IDS } from './player.js';
import { plantEcho } from './echo.js';
import { View } from './view.js';
import { UI } from './ui.js';
import { Sound } from './audio.js';
import { Input } from './input.js';
import { Trace } from './trace.js';
import { createDev } from './dev.js';
import { clamp, lerp, fmtTime } from './util.js';

const TEST = /[?&]mute/.test(location.search), KEY = TEST ? 'limitless.marrow.test.' : 'limitless.marrow.'; // tests never touch a real save
const store = {
  get(k, d) { try { const v = localStorage.getItem(KEY + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { /* full or blocked */ } },
  del(k) { try { localStorage.removeItem(KEY + k); } catch { /* blocked */ } },
};
const canvas = document.getElementById('game'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const world = new World(), player = new Player(world), V = new View(canvas, world), ui = new UI(V.press), sound = new Sound(), input = new Input(), kc = new Killcam(canvas, { seconds: 5, fps: 30, width: 800 });
const settings = store.get('settings', { sound: true }); sound.enabled = settings.sound !== false; input.onAny = () => sound.unlock(); V.calm = calm.matches; calm.addEventListener?.('change', () => { V.calm = calm.matches; });

// Two ways to climb. 'bare' is how the game always worked, so old saves and old best times belong to it.
export const MODES = { long: { name: 'The long climb', note: 'Bells always bring you back. Old bones work.' }, bare: { name: 'Bare bones', note: 'Each bell brings you back once. No old bones.' } };
const STEP = 1 / 240, stored = store.get('best', null);
const S = {
  mode: 'title', back: 'title', time: 0, simTime: 0, player, ghost: null, showEcho: false, charges: 3, memory: null, run: null, rival: null, rivalPose: null, menu: 0, confirm: null, banner: null, toasts: [], pending: null, busy: false, ending: null, speech: null,
  best: { bare: stored, long: store.get('best.long', null) }, hearts: store.get('hearts', 0), found: store.get('bones', []).filter((b) => BONES[b]), stamps: store.get('prints', []), stampsAll: world.prints.length, met: store.get('met', []), sound: settings.sound !== false, device: 'kb', pulse: 0, night: false,
  key: (k) => input.name(k), fill: (s) => s.replace(/\{(\w+)\}/g, (m, k) => input.name(k)), saveT: 0, traceT: 0,
};
const trace = new Trace();
const photo = document.createElement('img'); photo.alt = ''; photo.style.cssText = 'position:fixed;left:50%;top:50%;max-width:78vw;max-height:80vh;transform:translate(-50%,-50%) rotate(-1.6deg);border:18px solid #f4eee0;box-shadow:9px 9px 0 #2350a8;display:none'; document.body.appendChild(photo);

// ------------------------------------------------------------------ runs
const freshRun = (mode) => ({ mode, time: 0, falls: 0, echoes: 0, bellsRung: [], zoneMax: 0, bestH: 0, lastEchoSave: -999, crumples: 0, returns: 0, splits: {}, seen: [], bone: null, summited: 0 });
const pure = () => S.run && S.run.mode === 'bare';
// Your best climb rides along as a pale echo. (Climbs from before the tower was rebuilt keep their times, their path no longer fits.)
function rivalFor(mode) { const r = store.get('ghost2.' + mode, null), t = r && Trace.load(r.trace); return t ? { trace: t, splits: r.splits || {}, time: r.time || 0, top: r.top || 0 } : null; }
function keepGhost() { const run = S.run; if (!run || run.noGhost || trace.n < 25) return; const old = store.get('ghost2.' + run.mode, null), time = run.summited || 0, top = run.bestH; if (!old || (time ? !old.time || time < old.time : !old.time && top > old.top)) store.set('ghost2.' + run.mode, { time, top, splits: run.splits, trace: trace.save() }); }
function clean() { world.clearCrystals(); world.mendCracks(); S.toasts.length = 0; S.banner = null; S.pending = null; S.speech = null; S.confirm = null; }
function newRun(mode = 'long') {
  keepGhost(); S.run = freshRun(mode); S.rival = rivalFor(mode); trace.clear(); S.charges = 3; S.memory = null; for (const b of world.bells) { b.rung = false; b.swing = b.swingV = 0; } clean();
  player.time = 0; player.wear(null); player.reset(world.start.x, -world.start.h); S.simTime = 0; store.del('run'); store.del('trace'); startPlay(); S.banner = { ...ZONES[0], t: 0, dur: 4.2 };
}
function stand(x, h) { // a saved place, or the nearest ledge to it if the tower has changed since
  player.reset(x, -h + 2); const got = -player.tipY - 5; if (player.contact.seg && Math.abs(got - h) < 40 && player.snapGround()) return;
  let best = world.route[0], d = 1e9; for (const r of world.route) { const q = Math.abs(r.h - h) + (r.h > h + 60 ? 400 : 0) + Math.abs((r.x1 + r.x2) / 2 - x) * 0.2; if (q < d) { d = q; best = r; } } player.reset((best.x1 + best.x2) / 2, -best.h);
}
function continueRun() {
  const sv = store.get('run', null); if (!sv) return newRun(); S.run = { ...freshRun('bare'), ...sv.run }; if (!MODES[S.run.mode]) S.run.mode = 'bare'; S.charges = sv.charges ?? 3; S.memory = sv.memory && world.bells[sv.memory.id] ? sv.memory : null; clean();
  for (const b of world.bells) { b.rung = S.run.bellsRung.includes(b.id); b.swing = 0; } S.rival = rivalFor(S.run.mode); const t = sv.v === 2 ? Trace.load(store.get('trace', null)) : null; trace.clear(); if (t) { trace.buf.set(t.buf); trace.n = t.n; trace.step = t.step; } else if (S.run.time > 5) S.run.noGhost = true;
  player.wear(pure() ? null : S.run.bone); stand(sv.x, sv.h); startPlay(); S.banner = { ...(regionAt(sv.x, sv.h) || ZONES[zoneIndexAt(sv.h)]), t: 0, dur: 3.4 };
}
function saveRun(full = false) {
  if (!S.run || S.mode === 'ending') return; if (full && !S.run.noGhost && !S.run.summited) store.set('trace', trace.save()); if (player.state === 'crumple' || player.contact.mat === 'crystal') return;
  store.set('run', { v: 2, x: player.state === 'ground' ? player.tipX : S.lastX ?? player.tipX, h: player.lastGroundH - 5, run: S.run, charges: S.charges, memory: S.memory });
}
function startPlay() { S.mode = 'play'; S.lock = true; V.cam.up = undefined; V.cam.shift = 0; V.cam.sun = undefined; V.cam.sunY = undefined; V.follow(S, 0, true); V.rbOn = false; kc.clear(); sound.unlock(); sound.scene('climb'); }
function pause() { if (S.mode !== 'play') return; S.mode = 'pause'; S.menu = 0; saveRun(true); sound.scene('pause'); }
function resume() { S.mode = 'play'; S.lock = true; sound.scene('climb'); }
function toTitle() { saveRun(true); keepGhost(); clean(); S.mode = 'title'; S.menu = 0; S.run = null; S.ending = null; S.rivalPose = null; player.wear(null); titleStage(); sound.scene('menu'); }
function leave() { saveRun(true); parent.postMessage({ type: 'limitless:home' }, '*'); }
function titleStage() { player.reset(262, 0); V.rbOn = false; S.titleT = 0; }

// ------------------------------------------------------------------ telling you things
function toast(text, dur = 2.4) { S.toasts = S.toasts.filter((t) => t.text !== text); S.toasts.unshift({ text, t: 0, dur }); S.toasts.length = Math.min(S.toasts.length, 2); }
function queueKC(delay, opts) { if (!S.pending && !S.busy) S.pending = { t: delay, opts }; }
async function runKC(opts) { S.busy = true; sound.charge(0); await kc.play(opts); S.busy = false; last = performance.now(); input.endFrame(); S.lock = true; if (S.mode === 'ending' && S.ending.phase === 0) S.ending.phase = 1; }

// ------------------------------------------------------------------ the echo and the bell
function tryEcho() {
  if (S.charges <= 0) { sound.denied(); toast('No echoes left. Moss gives them back', 2); return null; }
  const c = plantEcho(world, player, S.simTime); if (!c) { sound.denied(); return null; }
  S.charges--; S.run.echoes++; S.pulse++; sound.echo(c.save); V.hit(0.5); V.spray(c.x, c.y, 18, { v: 5, g: 2, r: 0.1, w: 2.4 }); V.ring(c.x, c.y, 90, { a1: 1, b1: 0, flat: 0.4 }); return c;
}
const canRecall = () => !!S.memory && !(pure() && S.memory.used);
function tryRecall() {
  if (!canRecall()) { sound.denied(); toast(S.memory ? 'That bell is spent' : 'Ring a bell first', 1.8); return; }
  const b = world.bells[S.memory.id]; S.memory.used = true; S.run.returns++; V.spray(player.x, player.y, 26, { v: 6 }); player.reset(b.standX, -b.standH); player.lastGroundH = b.standH; if (!pure()) S.charges = 3; world.mendCracks(); sound.recall(); V.hit(1); V.ring(player.x, player.y, 110, { a1: 1, b1: 0, flat: 1 }); if (pure()) toast('The bell is spent', 2); V.follow(S, 0, true); V.rbOn = false; b.swingV += 4;
}
function wear(id) { if (!S.run) return; player.wear(id); S.run.bone = id; S.pulse++; sound.bone(); V.spray(player.x, player.y, 12, { v: 3 }); }
function swapBone() {
  if (pure()) { if (S.found.length) toast('Bare bones: only your own', 1.8); return; } if (!S.found.length || player.crumpled) { sound.denied(); return; }
  const o = [null, ...BONE_IDS.filter((b) => S.found.includes(b))], n = o[(o.indexOf(player.bone) + 1) % o.length]; wear(n); toast(n ? `${BONES[n].name}. ${S.fill(BONES[n].gives)}` : 'Your own bones', 2.6);
}

// ------------------------------------------------------------------ what the skeleton did
function events() {
  for (const e of player.events) {
    const title = S.mode === 'title';
    if (e.type === 'hop') sound.hop(e.mat, title); else if (e.type === 'launch') { sound.boing(e.power, e.bounce, e.mat); V.spray(e.x, e.y, 5 + e.power * 9, { v: 2 + e.power * 3, spread: 2.6, g: 5, b1: 0 }); V.ring(e.x, e.y, 34 + e.power * 60, { life: 0.4 }); if (e.mat === 'mush' && player.contact.seg.poly) V.bump(player.contact.seg.poly); }
    else if (e.type === 'stroke') { sound.stroke(e.power); V.spray(e.x, e.y, 10, { v: 3, g: -4, r: 0.14, life: 1.2, a1: 0 }); }
    else if (e.type === 'kick') { sound.kick(); V.ring(e.x, e.y, 60, { a1: 1, b1: 0, flat: 0.5 }); V.spray(e.x, e.y, 10, { v: 5 }); }
    else if (e.type === 'splash') { sound.splash(Math.min(1, e.v / 900), e.into); V.spray(e.x, e.y, 10 + Math.min(22, e.v / 40), { v: 3 + e.v * 0.006, spread: 1.7, g: 14, a1: 0, r: 0.13 }); V.ring(e.x, e.y, 110, { a1: 0, b1: 1 }); }
    else if (e.type === 'land') {
      if (!e.rebuilt && !e.hop) { sound.land(e.impact, e.mat); V.spray(e.x, e.y, 4 + Math.min(14, e.impact / 80), { v: 1.5 + e.impact * 0.003, spread: 2.8, g: 6, a1: e.impact > 700 ? 1 : 0 }); if (e.impact > 500) V.ring(e.x, e.y, Math.min(150, e.impact / 9)); if (e.impact > 700) V.hit(Math.min(1, e.impact / 1500)); if (e.mat === 'mush' && player.contact.seg.poly) V.bump(player.contact.seg.poly); }
      if (title || S.mode !== 'play') continue;
      if (e.crystal) { e.crystal.hits++; if (e.peakDrop > 380 && e.crystal.save && S.simTime - S.run.lastEchoSave > 25) { S.run.lastEchoSave = S.simTime; toast('Caught by yourself', 2); queueKC(0.75, { title: 'ECHO SAVE', subtitle: `caught by your own past after ${Math.round(e.peakDrop / PX_PER_M)} m`, accent: V.zone.a, slowmo: 0.45, lastSeconds: 3.4 }); } }
      if (e.drop > 300) { S.run.falls++; const m = Math.round(e.drop / PX_PER_M); toast(`Fell ${m} m`, 2); if (e.drop > 900 && canRecall() && !pure() && (S.run.hints = (S.run.hints || 0) + 1) <= 3) toast(S.fill('{recall} takes you back to the bell'), 4); if (e.drop > 1250 && (S.run.time - (S.run.dropAt ?? -999) > 100 || m > (S.run.dropMax || 0) + 15)) { S.run.dropAt = S.run.time; S.run.dropMax = Math.max(m, S.run.dropMax || 0); queueKC(0.9, { title: 'BONE DROP', subtitle: `${m} metres down, fall ${S.run.falls}`, accent: V.zone.a, slowmo: 0.5, lastSeconds: 4.5 }); } }
      const g = player.contact.seg; if (g && g.poly) { if (g.poly.summit && !S.run.summited) reachSummit(); else if (g.poly.heart) reachHeart(); }
    } else if (e.type === 'crumple') { S.run && S.run.crumples++; sound.clatter(); V.hit(1.4); V.spray(e.x, e.y, 22, { v: 7, g: 12, r: 0.13 }); V.ring(e.x, e.y + 14, 190, { life: 0.7 }); }
    else if (e.type === 'reassemble') sound.gather(); else if (e.type === 'click') sound.click(e.i); else if (e.type === 'clatter') sound.clack(Math.min(1, e.v / 700)); else if (e.type === 'jaw') sound.jaw(); else if (e.type === 'knock') { sound.knock(Math.min(1, e.v / 500), e.head); if (e.head) V.spray(e.x, e.y - 12, 7, { v: 3, b1: 0 }); } else if (e.type === 'scrape') sound.scrape(e.v); else if (e.type === 'crack') sound.crack();
  }
  player.events.length = 0;
}
const touch = (x, y, r) => { const P = player.pose, q = r * r, t = (a, b) => (a - x) ** 2 + (b - y) ** 2 < q; return t(player.x, player.y) || (!player.crumpled && (t(P.sku[0], P.sku[1]) || t(player.tipX, player.tipY) || t(P.che[0], P.che[1]))); };
function touches(dt) {
  for (const b of world.bells) {
    b.swingV += (-b.swing * 24 - b.swingV * 1.2) * dt; b.swing += b.swingV * dt;
    if (Math.abs(b.swingV) < 2 && touch(b.x, -b.h + 6, 40)) { b.swingV += (player.vx >= 0 ? 1 : -1) * 3; const fresh = !b.rung, move = !pure() && (!S.memory || S.memory.id !== b.id); sound.bell(fresh); if (fresh || move) { if (fresh) { b.rung = true; S.run.bellsRung.push(b.id); } S.memory = { id: b.id, used: false }; V.hit(0.6); V.ring(b.x, -b.h, 150, { a1: 1, b1: 0, flat: 1, life: 1 }); if (fresh) toast(S.fill(pure() ? '{recall} brings you back here, once' : '{recall} brings you back here'), S.run.bellsRung.length < 3 ? 3.4 : 1.8); saveRun(true); } }
  }
  for (const b of world.bones) {
    if (!touch(b.x, -b.h - 66, 50)) { b.near = false; continue; } if (b.near) continue; b.near = true; const fresh = !S.found.includes(b.id), B = BONES[b.id];
    if (fresh) { S.found.push(b.id); store.set('bones', S.found); sound.relic(); V.hit(1); V.spray(b.x, -b.h - 66, 30, { v: 6, g: 2 }); V.ring(b.x, -b.h - 66, 140, { a1: 1, b1: 0, flat: 1, life: 0.9 }); S.banner = { name: B.name, sub: S.fill(B.gives), sub2: B.costs, note: pure() ? 'It waits for your next long climb' : S.fill(S.found.length > 1 ? '{swap} changes bones' : '{swap} takes it off and on'), t: 0, dur: 6 }; }
    if (!pure() && player.bone !== b.id) wear(b.id);
  }
  for (const p of world.prints) if (!S.stamps.includes(p.id) && touch(p.x, -p.h, 48)) { S.stamps = [...S.stamps, p.id]; store.set('prints', S.stamps); sound.stamp(); V.hit(1.5); V.spray(p.x, -p.h, 18, { v: 5 }); toast(`Misprint, ${S.stamps.length} of ${S.stampsAll}`, 2.6); }
  if (player.state === 'ground' && S.charges < 3) for (const m of world.moss) if (player.tipX >= m.x1 - 6 && player.tipX <= m.x2 + 6 && Math.abs(-player.tipY - m.h) < 14) { S.charges = 3; sound.moss(); S.pulse++; V.spray(player.tipX, player.tipY, 18, { v: 4, g: -1, w: 2, life: 1 }); }
  let say = null; for (const f of world.folk) if (Math.abs(f.x - player.x) < 190 && player.h - f.h > -40 && player.h - f.h < 330) say = f; if (say !== S.speech) { S.speech = say; if (say) { sound.voice(say.id); V.folk.greet(say.id); if (!S.met.includes(say.id)) { S.met = [...S.met, say.id]; store.set('met', S.met); } } }
}

// ------------------------------------------------------------------ the top
function reachSummit() {
  const run = S.run; run.summited = run.time; S.mode = 'ending'; const t = run.time, bk = run.mode, prev = S.best[bk], isBest = !prev || t < prev.time; keepGhost();
  if (isBest) { S.best[bk] = { time: t, falls: run.falls, echoes: run.echoes, returns: run.returns }; store.set(bk === 'bare' ? 'best' : 'best.long', S.best[bk]); } const st = store.get('stats', { summits: 0 }); st.summits++; store.set('stats', st); store.del('trace');
  store.set('run', { v: 2, x: 300, h: SUMMIT_H, run, charges: 3, memory: S.memory }); // standing at the gate, so closing the game here loses nothing
  S.ending = { kind: 'gate', t: 0, phase: 0, isBest, time: t, prev: prev ? prev.time : t, falls: run.falls, h0: SUMMIT_H / 50, date: new Date().toLocaleDateString('en-CA', { day: 'numeric', month: 'long', year: 'numeric' }) }; S.menu = 0; S.speech = null; sound.summit(); V.hit(1); S.pending = null; S.toasts.length = 0; S.banner = null;
  S.kcT = setTimeout(() => runKC({ title: 'SUMMIT', subtitle: `${MODES[bk].name}, ${fmtTime(t)}, ${run.falls} falls`, accent: '#ffc02e', slowmo: 0.5, lastSeconds: 4 }), 900);
}
function reachHeart() {
  const run = S.run, b = store.get('best.heart', null), isBest = !b || run.time < b; S.mode = 'ending'; S.hearts++; store.set('hearts', S.hearts); if (isBest) store.set('best.heart', run.time); S.ending = { kind: 'heart', t: 0, phase: 0, isBest, time: run.time, prev: b || run.time, falls: run.falls }; S.menu = 0; S.speech = null; store.del('run'); store.del('trace'); S.pending = null; S.toasts.length = 0; S.banner = null; sound.heart(1); V.hit(1); sound.scene('photo');
  S.kcT = setTimeout(() => runKC({ title: 'HEARTBEAT', subtitle: `${fmtTime(run.time)}, ${run.falls} falls`, accent: '#ff5a86', slowmo: 0.5, lastSeconds: 4 }), 900);
}
function through() { S.ending = null; player.reset(300, -SUMMIT_H); S.charges = 3; startPlay(); S.banner = { name: 'The gate is open', sub: 'keep climbing', t: 0, dur: 4 }; saveRun(); }
function rest() { store.del('run'); S.run = null; toTitle(); }
function ending(dt) {
  const E = S.ending, c = V.cam; for (let i = 0, n = Math.round(dt / STEP); i < n; i++) player.step(STEP, NOINP); events(); if (S.mode !== 'ending') return; player.updateRig(dt);
  if (E.phase === 0) { V.follow(S, dt); return; } E.t += dt;
  if (E.kind === 'gate') {
    if (!E.photo && E.t > 0.4) { E.photo = true; E.pt = 0; E.shot = 0; player.reset(262, -SUMMIT_H); c.x = 5.7; c.h = SUMMIT_H / 50 + 3.1; c.z = 0.72; c.yaw = 0; c.up = 0.7; c.sun = 0.02; c.sunY = 0.42; sound.scene('photo'); V.rbOn = false; }
    if (E.photo) { c.yaw = 0; if (E.t > 1.5 && !E.shot) { E.shot = 1; sound.shutter(); V.hit(1.6); E.snap = true; } if (E.shot) E.pt = clamp((E.t - 1.7) / 1.1, 0, 1); const e = 1 - (1 - E.pt) ** 3, a = Math.max(1.45, V.press.w / V.press.h); c.z = 0.72 + 0.34 * e; c.shift = 2.12 * a * e; c.h = SUMMIT_H / 50 + 3.1 - 1.25 * e; }
  } else { E.beat = (E.beat || 0) - dt; if (E.beat <= 0) { E.beat = Math.max(0.85, 1.5 - E.t * 0.05); E.thump = 1; sound.heart(Math.min(1, 0.5 + E.t * 0.06)); } E.thump = Math.max(0, (E.thump || 0) - dt * 2.4); c.x = lerp(c.x, 17.5, 1 - Math.exp(-dt)); c.h = lerp(c.h, HEART_H / 50 + 3.4, 1 - Math.exp(-dt)); c.z = lerp(c.z, 1.7, 1 - Math.exp(-dt * 0.3)); }
  if (E.t > (E.kind === 'gate' ? 2.6 : 9)) menu(items());
}
const NOINP = { dir: 0, aim: null, charge: false, kick: false };
function keepPhoto() { const c = document.createElement('canvas'), w = 960; c.width = w; c.height = 640; const s = canvas, k = Math.min(s.width / 960, s.height / 640); c.getContext('2d').drawImage(s, (s.width - 960 * k) / 2, (s.height - 640 * k) / 2, 960 * k, 640 * k, 0, 0, w, 640); try { store.set('photo', c.toDataURL('image/jpeg', 0.72)); } catch { /* no room */ } }

// ------------------------------------------------------------------ menus
const go = (m) => () => (store.get('run', null) ? (S.confirm = { text: 'Leave your saved climb?', act: () => newRun(m), sel: 1 }) : newRun(m));
const soundItem = () => ({ label: S.sound ? 'Sound on' : 'Sound off', act: () => { S.sound = settings.sound = !S.sound; store.set('settings', settings); sound.setEnabled(S.sound); } }), ctl = () => ({ label: 'Controls', act: () => { S.back = S.mode; S.mode = 'controls'; } }),
  setting = () => ({ label: 'Settings', act: () => { S.back = S.mode; S.mode = 'settings'; S.menu = 0; } });
function items() {
  if (S.mode === 'title') { const sv = store.get('run', null), L = []; if (sv) L.push({ label: `Continue, ${Math.max(0, Math.round(sv.h / PX_PER_M))} m`, act: continueRun }); L.push({ label: 'New climb', act: () => { S.mode = 'pick'; S.back = 'title'; S.menu = 0; } }); if (store.get('photo', null)) L.push({ label: 'Photograph', act: () => { photo.src = store.get('photo', ''); photo.style.display = 'block'; } }); L.push(ctl(), setting(), { label: 'Leave game', act: leave }); return L; }
  if (S.mode === 'settings') return [soundItem(), { label: DEV.on ? 'Dev mode on' : 'Dev mode off', note: DEV.on ? 'Your real climb is safe' : 'Plays on a copy of your climb', act: () => { saveRun(true); DEV.set(!DEV.on); } }, { label: 'Back', act: backOne }];
  if (S.mode === 'pick') { const b = (m) => (S.best[m] ? ` Best ${fmtTime(S.best[m].time)}` : ''); return [{ label: MODES.long.name, note: MODES.long.note + b('long'), act: go('long') }, { label: MODES.bare.name, note: MODES.bare.note + b('bare'), act: go('bare') }, { label: 'Back', act: backOne }]; }
  if (S.mode === 'pause') return [{ label: 'Resume', act: resume }, { label: 'Back to the bell', act: () => { resume(); tryRecall(); }, dim: !canRecall() }, ...(DEV.on ? [{ label: 'Dev panel', act: () => dev.toggle(true) }] : []), ctl(), setting(), { label: 'Start over', act: () => { S.confirm = { text: 'Start again from the ground?', act: () => newRun(S.run.mode), sel: 1 }; } }, { label: 'Save and quit', act: toTitle }];
  if (S.mode === 'ending' && S.ending.kind === 'gate') return [{ label: 'Through the gate', act: through }, { label: 'Rest here', act: rest }]; return [{ label: 'Rest', act: rest }];
}
function backOne() { if (S.mode === 'pick') { S.mode = 'title'; S.menu = 0; } else if (S.mode === 'controls' || S.mode === 'settings') { S.mode = S.back; S.menu = 0; } else if (S.mode === 'pause') resume(); }
function menu(L) {
  const m = input.mouse, over = ui.hover(m.x, m.y), moved = performance.now() - m.moved < 60;
  if (photo.style.display === 'block') { if (input.ok() || input.back() || m.hit) { photo.style.display = 'none'; sound.ui('back'); } return; }
  if (S.confirm) { const c = S.confirm; if (input.side() || input.up() || input.downM()) { c.sel = 1 - c.sel; sound.ui('move'); } if (input.back()) { S.confirm = null; sound.ui('back'); return; } if (over != null && moved) c.sel = over; if (input.ok() || (m.hit && over != null)) { if (m.hit && over != null) c.sel = over; sound.ui(c.sel ? 'back' : 'ok'); S.confirm = null; if (!c.sel) c.act(); } return; }
  if (S.mode === 'controls') { if (input.back() || input.ok() || m.hit) { backOne(); sound.ui('back'); } return; }
  if (input.back() && (S.mode === 'pick' || S.mode === 'pause' || S.mode === 'settings')) { backOne(); sound.ui('back'); return; }
  if (input.up()) { S.menu = (S.menu + L.length - 1) % L.length; sound.ui('move'); } if (input.downM()) { S.menu = (S.menu + 1) % L.length; sound.ui('move'); } if (over != null && moved && over !== S.menu && L[over]) { S.menu = over; sound.ui('move'); } S.menu = clamp(S.menu, 0, L.length - 1);
  if (input.ok() || (m.hit && L[over])) { if (m.hit && L[over]) S.menu = over; const it = L[S.menu]; if (it.dim) { sound.denied(); return; } sound.ui('ok'); it.act(); }
}

// ------------------------------------------------------------------ the loop
let last = performance.now(), acc = 0, fake = null; const pinp = { dir: 0, aim: null, charge: false, kick: false };
function title(dt) { // the poster: the skeleton at the top of a bounce, a paper sun behind it
  S.titleT = (S.titleT || 0) + dt; const u = S.titleT % 3.4; NOT.dir = player.tipX > 300 ? -1 : player.tipX < 225 ? 1 : 0; NOT.charge = u > 1.2 && u < 1.48; for (let i = 0, n = Math.round(dt / STEP); i < n; i++) player.step(STEP, NOT); events(); player.updateRig(dt);
  const c = V.cam; c.x = 5.2; c.h = 2.4; c.z = 0.53; c.yaw = 0.74 + Math.sin(S.time * 0.12) * 0.02; c.up = 0; c.shift = 2.5; c.sun = -0.3; c.sunY = 0.42;
}
const NOT = { dir: 0, aim: null, charge: false, kick: false };
function play(dt) {
  if (input.pause()) { pause(); sound.ui('ok'); return; } if (input.echo()) tryEcho(); if (input.recall()) tryRecall(); if (input.swap()) swapBone(); if (!input.coil()) S.lock = false;
  acc += dt; let n = 0; pinp.dir = input.dir(); pinp.aim = input.ax[0] && !pinp.dir ? -input.ax[0] * MAX_LEAN : null; pinp.charge = input.coil() && !S.lock; pinp.kick = input.kick();
  if (dev.before(dt)) { acc = 0; S.simTime += dt; player.time += dt; }
  while (acc >= STEP && n < 14) { const q = fake ? fake.step(STEP) : pinp; player.step(STEP, q); pinp.kick = false; acc -= STEP; n++; S.simTime += STEP; } if (n >= 14) acc = 0;
  const run = S.run; run.time += dt; if (!run.summited && !run.noGhost) trace.push(run.time, player.x, player.h, player.th); S.rivalPose = S.rival && !run.summited ? S.rival.trace.at(run.time, S._rp || (S._rp = {})) : null;
  player.updateRig(dt); world.updateCrystals(dt, (c) => { sound.shatter(); V.spray(c.x, c.y, 20, { v: 4, g: 12, w: 2 }); }); world.updateCracks(dt, (p) => { sound.crumble(); V.spray((p.x1 + p.x2) / 2, -p.top + 30, 22, { v: 3, g: 12, w: (p.x2 - p.x1) / 50, a1: 1, b1: 0.99 }); }, () => sound.mend()); events(); if (S.mode !== 'play') return; touches(dt);
  S.ghost = player.ghostAt(ECHO_DELAY, S._g || (S._g = {})); S.echoT = Math.max(0, (S.echoT || 0) - dt); let need = false; if (S.charges > 0) for (const r of world.route) if (r.echo && r.h > player.lastGroundH + 100 && r.h - player.lastGroundH < 1000 && r.h - player.lastGroundH > 480) need = true; S.showEcho = need;
  sound.charge(player.holding && (player.state === 'ground' || player.water) ? player.charge : 0); sound.wet(!!player.water); sound.breath(world, player, S.simTime); const h = player.h; if (h > run.bestH) run.bestH = h; if (player.state === 'ground') S.lastX = player.tipX;
  const zi = zoneIndexAt(h); if (zi > run.zoneMax && player.state === 'ground') { run.zoneMax = zi; run.splits[zi] = Math.round(run.time); const was = S.rival && S.rival.splits[zi], d = was ? Math.round(run.time - was) : 0; S.banner = { ...ZONES[zi], note: was ? (Math.abs(d) < 1 ? 'Level with your best' : `${gap(Math.abs(d))} ${d < 0 ? 'ahead of' : 'behind'} your best`) : '', t: 0, dur: 4.2 }; sound.sheet(); saveRun(true); }
  const reg = regionAt(player.x, h); if (reg && !run.seen.includes(reg.id)) { run.seen.push(reg.id); S.banner = { ...reg, t: 0, dur: 4.2 }; sound.sheet(); } V.follow(S, dt);
  sound.climb(h, player, world.windAt(player.x, h, S.simTime), dt); if (h > 17000) sound.pulseNear(clamp((h - 17000) / 1500, 0, 1), dt); S.saveT += dt; S.traceT += dt; if (S.saveT > 2.5) { S.saveT = 0; saveRun(S.traceT > 20); if (S.traceT > 20) S.traceT = 0; }
}
const gap = (s) => (s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`);
function tick(dt, now) {
  S.time += dt; S.device = input.device; S.night = V.night;
  if (S.mode === 'title' || S.mode === 'pick' || ((S.mode === 'controls' || S.mode === 'settings') && S.back === 'title')) { title(dt); menu(S.mode === 'controls' ? [] : items()); } else if (S.mode === 'controls' || S.mode === 'settings' || S.mode === 'pause') { if (S.mode === 'pause' && !S.confirm && input.pause()) { resume(); sound.ui('back'); } else menu(S.mode === 'controls' ? [] : items()); sound.charge(0); } else if (S.mode === 'play') play(dt); else if (S.mode === 'ending') ending(dt);
  if (S.mode === 'play' || S.mode === 'ending') { if (S.banner) { S.banner.t += dt; if (S.banner.t > S.banner.dur) S.banner = null; } for (let i = S.toasts.length - 1; i >= 0; i--) { S.toasts[i].t += dt; if (S.toasts[i].t > S.toasts[i].dur) S.toasts.splice(i, 1); } }
  const still = S.mode === 'pause' || ((S.mode === 'controls' || S.mode === 'settings') && S.back !== 'title'), t = ui.hover(input.mouse.x, input.mouse.y); document.body.style.cursor = t != null ? 'pointer' : S.mode === 'play' ? 'none' : 'default'; ui.draw(S, { items }); V.draw(S, still ? 0 : dt); if (S.ending && S.ending.snap) { S.ending.snap = false; keepPhoto(); } if (S.mode === 'play' || S.mode === 'ending') kc.capture(now); input.endFrame();
  if (S.pending && S.mode === 'play') { S.pending.t -= dt; if (S.pending.t <= 0) { const o = S.pending.opts; S.pending = null; runKC(o); } }
}
let held = false;
function frame(now) { requestAnimationFrame(frame); if (kc.playing || held) { last = now; return; } const raw = now - last, dt = clamp(raw / 1000, 0, 0.05) * dev.rate; last = now; dev.count(now); input.poll(); tick(dt, now); if (raw < 100 && document.hasFocus()) { slow = slow * 0.98 + raw * 0.02; if (slow > 20.5 && V.press.quality > 0.4 && now > calmUntil) { V.press.quality *= 0.75; V.press.resize(); slow = 16; calmUntil = now + 4000; } } } // a tired machine prints a little coarser
let slow = 16, calmUntil = 6000;
const away = () => { if (S.mode === 'play' && !kc.playing && !held) pause(); sound.hush(true); };
addEventListener('blur', away); document.addEventListener('visibilitychange', () => (document.hidden ? away() : sound.hush(false))); addEventListener('focus', () => sound.hush(false)); addEventListener('pagehide', () => saveRun(true)); addEventListener('resize', () => V.press.resize());
const dev = createDev({ S, world, player, V, input, store, newRun, pause, resume, wear, reachSummit, reachHeart, busy: () => kc.playing || S.busy || S.mode === 'ending' });
titleStage(); sound.scene('menu'); requestAnimationFrame(frame);

if (TEST) window.__t = {
  async bot(max = 240, from = 0, stop = 53) { // climb by itself, unseen. Says how it went
    const { Bot } = await import('./bot.js'), d = V.draw, u = ui.draw, pk = kc.play, titles = []; V.draw = () => { V.zone = ZONES[zoneIndexAt(player.h)]; }; ui.draw = () => {}; kc.play = async (o) => { titles.push(o.title); }; if (from) { const r = world.route[from]; this.at((r.x1 + r.x2) / 2, r.h); }
    const b = new Bot(world, player, () => tryEcho()); b.i = from; if ('stop' in b) b.stop = stop; fake = b; const t0 = S.run.time, marks = []; let n = 0, hi = 0; while (S.mode === 'play' && S.run.time - t0 < max) { tick(1 / 60, performance.now()); if (++n % 600 === 0) await 0; if (n % 60 === 0 && S.memory && player.state === 'ground' && canRecall() && world.bells[S.memory.id].standH > player.h + 500) { tryRecall(); b.mode = 'plan'; } if (S.run.bestH > hi + 1500) { hi = S.run.bestH; marks.push(Math.round(hi / 50) + 'm ' + Math.round(S.run.time - t0) + 's'); } }
    fake = null; V.draw = d; ui.draw = u; const out = { mode: S.mode, h: Math.round(player.h / 50), t: Math.round(S.run.time - t0), falls: S.run.falls, crumples: S.run.crumples, echoes: S.run.echoes, i: b.i, bells: S.run.bellsRung.length, met: S.met.length, prints: S.stamps.length, marks, titles, log: b.log.map((q) => q.join(':')).join(' ') }; setTimeout(() => { kc.play = pk; }, 1500); return out;
  }, // for tests: stop the clock, step it by hand, look
  S, dev, DEV, world, player, V, ui, sound, input, kc, store, frame, items, newRun, continueRun, toTitle, tryEcho, tryRecall, reachSummit, reachHeart, stand,
  hold(on = true) { held = on; last = performance.now(); }, step(ms = 16.7, n = 1) { for (let i = 0; i < n; i++) tick(ms / 1000, performance.now() + i * ms); },
  key(c, on = true) { on ? (input.down.add(c), input.hit.add(c)) : input.down.delete(c); }, ride(b) { fake = b; },
  at(x, h) { player.reset(x, -h); player.lastGroundH = h; V.follow(S, 0, true); V.rbOn = false; }, size(w, h) { V.press.resize(w, h); },
  async check(...a) { return (await import('./check.js')).check(world, V, S, ...a); }, // is up still up, on every ledge
  async shot(i, w = 1280, h = 720) { V.press.resize(w, h); ui.key = ''; ui.draw(S, { items }); V.draw(S, 0); const b = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.9)); await fetch('/__intro_frame?i=' + i, { method: 'POST', body: b }); return b.size; },
};
