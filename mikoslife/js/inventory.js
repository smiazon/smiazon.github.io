// ============================================================================
//  The bag (2026-12-13, the owner: "have an inventory thing where you can equip and use your tools, you can use Q and E as tools, and
//  equip two tools at once, but use one tool at a time (unless it's like soccer ball and radio). you can't do recorder and camera, or
//  smiphone and recorder. think logically").
//  - Items are given by quests (window.__mikoInv.give). What Miko already had keeps coming with her: the instant camera (taken from the
//    desk), the telescope (5 places), the radio (handed over in the opening).
//  - J opens the bag (controls.js 'bag', rebindable): a carnet page of what she carries, two pockets under it. Q and E (controls.js
//    'tool1' / 'tool2', handed on here as F13 / F14) put the chosen thing in that pocket; out of the bag they take that pocket's thing
//    in hand (again: hands empty). G ('tooluse', F16 when it isn't Sleep's key) uses the thing in hand: the snap, the puff, the kick.
//    (2026-12-13, the owner: "e tool shouldnt action with e, it should be g".) In bed G is the sleep (dream.js) and the tools are put away.
//  - One thing in use at a time, unless they share nothing: each tool says what it takes (paws, eyes, mouth, feet, music). Using one
//    puts away whatever it clashes with.
//  - The tools live in js/tools/, each a register({...}) call; the phone (another helper) plugs in the same way.
//  - Saved in miko.inv.v1 (save.js PROGRESS_KEYS: a new game empties the bag).
//  API (exports, and window.__mikoInv for the quests): give(id), has(id), equip(slot, id) (or equip(id, slot): 0/1 or 'q'/'e'),
//  onUse(id, cb) (cb({id, active}) after each use; returns an off function), isActive(id), useItem(id), register(def), take(id),
//  giveAll() (dev, also window.__miko.dbg.giveAll), use(slot), open(v), list(). A gain sends 'miko-item' ({detail:{id, name}}) and shows
//  a small card. def: { id, name, icon (svg inside a 48 box), takes: ['paws','eyes',...], use(), stop(), active(), up(), owned() }.
//  A quest's own thing (a keepsake) only needs { id, name, icon, use }: it takes one of the three spare places (SPARE) in the bag's order.
//  (2026-12-13, merged: the side session's start, finished here: the dream and the menus put tools away, the phone, the pocket synth.)
// ============================================================================
import { S } from './core.js';
import { AU, recPlay, recSeq, MBOX } from './audio.js';
import { keyOf, keyLabel, ACTIONS } from './controls.js';
import { dog } from './actors.js';

const KEY = 'miko.inv.v1';
const DEFS = new Map();
/* the bag's order: the tools, then three spare places a quest fills with things of its own (register a new id) */
export const SPARE = ['spare1', 'spare2', 'spare3'];
const ORDER = ['radio', 'camera', 'recorder', 'telescope', 'synth', 'phone', 'skateboard', 'lantern', ...SPARE];
const CUT = new Set(['ball', 'frisbee', 'kite']);/* (2026-12-25, the owner: the frisbee, the ball and the kite stay in the flat, things to sniff and nudge: they are not tools any more, and an old bag lets go of them) */
/* the quests' names for things (the smiphone is the phone) */
const AL = { smiphone: 'phone', laser: 'frisbee', bubbles: 'lantern' }, al = id => AL[id] || id;/* (2026-12-14, the owner: "change the tool of the laser pointer or also the bubbles, they're useless": the frisbee and the lantern take their places, under their old names too) */
export const INV = { own: new Set(), slot: ['radio', null], open: false, sel: 0, since: new Map(), fresh: new Set(), init: false, cbs: new Map(), film: 10, filmDay: -1, hand: -1 };/* (hand: the pocket whose thing is in hand, -1 none) *//* (film: the polaroid's shots left in the pack, tools/camera.js) */
try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j) { (j.own || []).forEach(i => INV.own.add(al(i))); if (Array.isArray(j.slot)) INV.slot = [j.slot[0] ? al(j.slot[0]) : null, j.slot[1] ? al(j.slot[1]) : null];/* (a save with the laser or the bubbles: the frisbee, the lantern) */ INV.init = !!j.init; for (const c of CUT) { INV.own.delete(c); INV.slot = INV.slot.map(q => q === c ? null : q); } if (j.film >= 0) INV.film = j.film | 0; if (j.filmDay !== undefined) INV.filmDay = j.filmDay | 0; if (j.hand === 0 || j.hand === 1) INV.hand = j.hand; } } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify({ own: [...INV.own], slot: INV.slot, init: INV.init, film: INV.film, filmDay: INV.filmDay, hand: INV.hand })); } catch (e) {} }
import('./save.js').then(m => m.onWipe && m.onWipe.push(() => { INV.own.clear(); INV.slot = ['radio', null]; INV.init = false; INV.film = 10; INV.filmDay = -1; INV.hand = -1; INV.fresh.clear(); stopAll(); paint(); })).catch(() => {});/* (a new game: the radio in the first pocket, as at the start) */
const ids = () => ORDER.filter(i => DEFS.has(i));

export const has = id => (id = al(id), INV.own.has(id)) || !!(window.__mikoDev && window.__mikoDev.tools && DEFS.has(id))/* (dev: every tool, layered over the save) */ || !!(DEFS.get(id) && DEFS.get(id).owned && safe(() => DEFS.get(id).owned()));
const safe = (f, d = false) => { try { return f(); } catch (e) { return d; } };
const isOn = d => !!(d && d.active && safe(() => d.active()));
const clash = (a, b) => a !== b && (a.takes || []).some(t => (b.takes || []).includes(t));

export const saveInv = () => save();
export function register(def) { if (!def || !def.id) return; if (!ORDER.includes(def.id)) { const i = ORDER.findIndex(o => SPARE.includes(o) && !DEFS.has(o)); if (i >= 0) ORDER[i] = def.id; else ORDER.push(def.id); }
  if (!def.takes) def.takes = ['paws'];/* (a quest's keepsake: held in the paws, like most things) */
  if (!def.active) { let on = false; const u = def.use; def.active = () => on; def.use = () => { on = !on; if (u) u(on); }; def.stop = def.stop || (() => { on = false; }); }
  DEFS.set(def.id, def); if (def.owned && def.id !== 'radio' && safe(() => def.owned())) INV.own.add(def.id);/* (hers from before the bag: in it, no card) */ firstPockets(); paint(); return def; }
/* the first time the bag is seen: the radio in Q (hers from the opening); the camera in E if she already took it from the desk */
function firstPockets() { if (INV.init || !DEFS.has('camera')) return; INV.init = true; if (!INV.slot[0]) INV.slot[0] = 'radio'; if (!INV.slot[1] && has('camera') && INV.slot[0] !== 'camera') INV.slot[1] = 'camera'; save(); }
export function give(id, quiet) { id = al(id); if (!DEFS.has(id) && !quiet) console.warn('[inventory] unknown item', id); const fresh = !INV.own.has(id); INV.own.add(id);/* (new to the bag: a thing she had before the bag existed is given quietly at the start, below) */
  const d = DEFS.get(id); if (d && d.onGive) safe(() => d.onGive());
  if (fresh) { INV.fresh.add(id); if (!INV.slot[0]) INV.slot[0] = id; else if (!INV.slot[1] && INV.slot[0] !== id) INV.slot[1] = id; if (!quiet) { chime(); card(id); }
    dispatchEvent(new CustomEvent('miko-item', { detail: { id, name: d ? d.name : id } })); }
  save(); paint(); dispatchEvent(new CustomEvent('miko-inv', { detail: { give: id } })); return fresh; }
export const isActive = id => isOn(DEFS.get(al(id)));
export function onUse(id, cb) { id = al(id); if (!INV.cbs.has(id)) INV.cbs.set(id, new Set()); INV.cbs.get(id).add(cb); return () => INV.cbs.get(id).delete(cb); }
/* use a thing by its name, pocketed or not (a quest's "show the ball" moment, a test) */
export function useItem(id) { id = al(id); const d = DEFS.get(id); if (!d || !has(id) || !canUse()) return false; return run(d); }
export function take(id) { id = al(id); INV.own.delete(id); INV.slot = INV.slot.map(s => s === id ? null : s); const d = DEFS.get(id); if (isOn(d)) safe(() => d.stop()); save(); paint(); }
const slotIx = s => s === 1 || s === 'e' || s === 'E' || s === 'tool2' || s === 'KeyE' ? 1 : 0;
export function equip(a, b) { let id = a, slot = b; if (a === 0 || a === 1 || /^(q|e|Q|E)$/.test(a || '') || (b && DEFS.has(al(b)))) { id = b; slot = a; } id = id && al(id);/* (equip(slot, id) as the quests write it, or equip(id, slot)) */
  if (id && !has(id)) return false; slot = slotIx(slot); const o = 1 - slot;
  if (id && INV.slot[o] === id) INV.slot[o] = INV.slot[slot];/* (in the other pocket: they swap) */
  const was = INV.slot[slot]; if (was && was !== id && was !== INV.slot[o] && isOn(DEFS.get(was))) safe(() => DEFS.get(was).stop());
  INV.slot[slot] = id || null; save(); paint(); pop(slot); return true; }
export function giveAll() { for (const id of ids()) { INV.own.add(id); const d = DEFS.get(id); if (d.onGive) safe(() => d.onGive()); } if (!INV.slot[0]) INV.slot[0] = ORDER[0]; if (!INV.slot[1]) INV.slot[1] = ORDER.find(i => i !== INV.slot[0]) || null; save(); paint(); }
function stopAll() { for (const d of DEFS.values()) if (isOn(d)) safe(() => d.stop()); }

/* use: put away what it clashes with, then the tool's own use (a toggle, a kick, a call) */
export function use(slot) { const id = INV.slot[slot ? 1 : 0], d = id && DEFS.get(id); if (!d || !has(id)) { hint(slot); return false; } run(d); pop(slot ? 1 : 0); return true; }
/* Q / E: that pocket's thing in hand (it comes out: the polaroid is raised), the one before put away; the same key again: hands empty.
   (2026-12-14, the owner: "we change the tool it still plays, the tool should cancel out": whatever leaves the hand stops, the radio, the
   ball and the phone's music too) */
const KEEP = d => false;
/* (2026-12-26, the owner: "Fix the way users use items like phones or radio, press j then q then r? For radio? It's too much": one key does the whole thing.
   Q or E takes the thing out and it starts at once, the same key puts it away. In the bag, Enter or a click does the same. The polaroid still waits for G to snap) */
const quick = d => !!d && !d.draw && (d.quick !== undefined ? d.quick : !SPARE.includes(d.id) && BUILT.has(d.id)), BUILT = new Set(['radio', 'recorder', 'telescope', 'synth', 'phone', 'skateboard', 'lantern']);
const shown = d => d.shown ? !!safe(() => d.shown()) : isOn(d);
export function hold(slot) { const s = slot ? 1 : 0; { const id = INV.slot[s], d = id && has(id) && DEFS.get(id); if (quick(d)) { const o = INV.hand >= 0 && INV.hand !== s && DEFS.get(INV.slot[INV.hand]); if (shown(d)) { safe(() => d.stop()); INV.hand = -1; } else { if (o && isOn(o)) safe(() => o.stop()); INV.hand = s; run(d); toast(d.name); } save(); paint(); pop(s); return true; } }
  const was = INV.hand, pid = was >= 0 ? INV.slot[was] : null, prev = pid && DEFS.get(pid);
  if (was === s) { INV.hand = -1; if (prev && isOn(prev) && !KEEP(prev)) safe(() => prev.stop()); save(); paint(); pop(s); return true; }
  const id = INV.slot[s], d = id && DEFS.get(id); if (!d || !has(id)) { hint(s); return false; }
  if (prev && prev !== d && isOn(prev) && !KEEP(prev)) safe(() => prev.stop());
  INV.hand = s; INV.fresh.delete(id); if (d.draw && !isOn(d)) { for (const o of DEFS.values()) if (clash(o, d) && isOn(o)) safe(() => o.stop()); safe(() => d.draw()); }
  save(); paint(); pop(s); toast(d.name); return true; }
export const inHand = () => INV.hand >= 0 && INV.slot[INV.hand] && has(INV.slot[INV.hand]) ? INV.slot[INV.hand] : null;
/* G: the thing in hand does its thing. The ball out and at her paws gets the kick whatever is in hand; hands empty (or the ball in hand),
   far off, it is called back. Nothing to do: false (G goes on: the grain, main.js) */
export function act() { const id = inHand(), d = id && DEFS.get(id), ball = DEFS.get('ball'), bo = ball && isOn(ball);
  if (bo && id !== 'ball' && ball.near && safe(() => ball.near())) return run(ball);
  if (d) { run(d); pop(INV.hand); return true; }
  if (bo) return run(ball);
  /* (2026-12-14, the owner: "none of the items work") hands empty, a thing in a pocket: G takes it out (the first pocket first) and uses it */
  const s = [0, 1].find(i => INV.slot[i] && DEFS.has(INV.slot[i]) && has(INV.slot[i]));
  if (s !== undefined && hold(s)) { const h = DEFS.get(INV.slot[s]); if (!h.draw && !quick(h)) run(h); return true; }/* (the polaroid: out is raised, the next G snaps) */
  return false; }
/* in bed (lying down, or the sleep begun): G is the sleep's, and the tools are put away */
export const inBed = () => { const z = window.__mikoDream; return !!(z && z.st && z.st !== 'idle') || !!S.indoor && ((dog.lie || 0) > 0.55 || (dog.curl || 0) > 0.55); };
const isUseKey = k => k === 'F16' || k === 'KeyG' && keyOf('tooluse') === keyOf('sleep');
function run(d) { const id = d.id; if (!isOn(d)) for (const o of DEFS.values()) if (clash(o, d) && isOn(o)) safe(() => o.stop());
  INV.fresh.delete(id); safe(() => d.use()); INV.since.set(id, performance.now()); paint();
  const cb = INV.cbs.get(id); if (cb) for (const f of cb) safe(() => f({ id, active: isOn(d) })); dispatchEvent(new CustomEvent('miko-use', { detail: { id, active: isOn(d) } })); return true; }
/* the dream (dream.js), a film, the waking, a menu over a moment: what's in her paws is put away (the ball and the radio stay as they are, but not in a dream) */
export const dreaming = () => { const z = window.__mikoDream; return !!z && (z.active !== undefined ? !!z.active : !!(z.st && z.st !== 'idle')); };
/* a tool raised by its old key (O, L, R) clashes too: the one in use longest is put away */
setInterval(() => { const on = [...DEFS.values()].filter(isOn); for (const d of on) if (!INV.since.has(d.id) || !INV.since.get(d.id)) INV.since.set(d.id, performance.now());
  for (const d of DEFS.values()) if (!isOn(d)) INV.since.set(d.id, 0);
  for (const a of on) for (const b of on) if (clash(a, b) && INV.since.get(a.id) < INV.since.get(b.id) && isOn(a)) safe(() => a.stop());
  const dr = dreaming(), held = S.cine || S.waking || S.fly || window.__mikoFly || S.tvFocus || !!(S.busyCore && S.busyCore());/* (a home moment too, 2026-12-14) */
  for (const d of on) if ((dr || inBed()) && d.id !== 'radio' && !(d.id === 'phone' && !S.phone)/* (music in bed: the radio's or the phone's) */ || held && (d.takes || []).some(t => t === 'paws' || t === 'eyes' || t === 'mouth') && d.id !== 'phone') safe(() => d.stop());
  if (dr && INV.open) openBag(false); document.body.classList.toggle('dream', dr);
  paintOn(); }, 200);

// ---------------------------------------------------------------- sound: the bag's soft rustle, a pocket's click, a new thing's chime
function tone(f, t0, dur, vol, type = 'sine') { const c = AU.ctx; if (!c || !AU.on) return; const t = c.currentTime + t0, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(AU.sfx || AU.master || c.destination); o.start(t); o.stop(t + dur + 0.05); }
/* (2026-12-21: real ones, the made ones only while they load: a bag's zip and rustle, BigSoundBank CC0; a buckle's click, Kenney CC0; a music box, BigSoundBank CC0; a key's tick, BigSoundBank CC0) */
function rustle(vol = 0.09, len = 0.22) { const c = AU.ctx; if (!c || !AU.on || !AU.noise) return; if (recPlay('bag', { vol: vol * 1.5, rate: len < 0.2 ? 1.12 : 1, vary: 0.05 })) return; const t = c.currentTime, n = c.createBufferSource(); n.buffer = AU.noise; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 0.7;
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); for (let i = 0; i < 4; i++) { const a = t + i * len / 4; g.gain.linearRampToValueAtTime(vol * (0.5 + Math.random() * 0.5), a + 0.015); g.gain.linearRampToValueAtTime(vol * 0.15, a + len / 4); }
  g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.05); n.connect(bp); bp.connect(g); g.connect(AU.sfx || AU.master || c.destination); n.start(t, Math.random()); n.stop(t + len + 0.1); }
const pocket = () => { if (recPlay('pocket', { vol: 0.12, vary: 0.05 })) return; tone(1760, 0, 0.05, 0.035, 'triangle'); tone(1174.7, 0.03, 0.09, 0.03, 'triangle'); };
function chime() { if (recSeq([[MBOX.ds5, 0, 1], [MBOX.g5, 0.09, 0.9], [MBOX.ds5, 0.18, 0.85, 2]], { vol: 0.06, wet: 0.2 })) return; [659.3, 987.8, 1318.5].forEach((f, i) => tone(f, i * 0.09, 0.9 - i * 0.15, 0.04)); }

// ---------------------------------------------------------------- the look: a carnet page and two pockets
const css = document.createElement('style'); css.id = 'invcss'; css.textContent = `
#invbag{position:fixed;inset:0;z-index:34;display:flex;align-items:center;justify-content:center;pointer-events:none;opacity:0;transition:opacity .32s var(--ek-ease,ease)}
#invbag.on{opacity:1;pointer-events:auto}
#invbag .veil{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 55%,rgba(14,12,10,.38),rgba(14,12,10,.72))}
#invbag .pg{position:relative;width:min(620px,92vw);padding:30px 34px 26px;background:var(--ek-sheet,#efebe2);color:var(--ek-ink,#1f1d1a);box-shadow:var(--ek-page,0 14px 36px rgba(0,0,0,.3));border-radius:3px;
  transform:translateY(18px) rotate(-.6deg) scale(.97);transition:transform .5s cubic-bezier(.2,.9,.25,1.05)}
#invbag.on .pg{transform:translateY(0) rotate(-.4deg) scale(1)}
#invbag .pg::before{content:'';position:absolute;left:22px;right:22px;top:0;height:6px;background:repeating-linear-gradient(90deg,transparent 0 10px,rgba(31,29,26,.12) 10px 12px)}
#invbag h2{margin:0 0 2px;font:italic 400 26px/1.1 var(--ek-serif,serif);letter-spacing:.01em}
#invbag .sub{font:500 11px/1 var(--ek-sans,sans-serif);letter-spacing:.14em;text-transform:uppercase;color:var(--ek-ink-3,#8e887d);margin-bottom:18px}
#invbag .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
#invbag .it{position:relative;aspect-ratio:1;border:1px solid var(--ek-rule,rgba(31,29,26,.14));border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;cursor:pointer;
  transition:transform .25s cubic-bezier(.2,.9,.3,1.3),background .2s,border-color .2s;background:rgba(255,255,255,.18)}
#invbag .it svg{width:46%;height:46%;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;transition:transform .35s cubic-bezier(.2,.9,.3,1.4)}
#invbag .it span{font:500 12px/1.15 var(--ek-sans,sans-serif);letter-spacing:.02em;text-align:center;padding:0 4px}
#invbag .it.sel{border-color:var(--ek-ink,#1f1d1a);background:rgba(255,255,255,.5);transform:translateY(-3px)}
#invbag .it.sel svg{transform:rotate(-6deg) scale(1.08)}
#invbag .it.none{border-style:dashed;cursor:default;color:var(--ek-ink-3,#8e887d)}#invbag .it.none svg{opacity:.22}
#invbag .it i{position:absolute;top:7px;right:8px;font:600 10px/1 var(--ek-sans,sans-serif);font-style:normal;color:var(--ek-acc,#b5541f)}
#invbag .it.new::after{content:'';position:absolute;top:8px;left:8px;width:6px;height:6px;border-radius:50%;background:var(--ek-acc,#b5541f)}
#invbag .pk{display:flex;gap:14px;margin-top:20px;align-items:stretch}
#invbag .pk b{flex:1;display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:10px;background:rgba(31,29,26,.06);box-shadow:var(--ek-deboss,inset 0 1px 2px rgba(0,0,0,.12));font:500 13px/1.2 var(--ek-sans,sans-serif);cursor:pointer}
#invbag .pk kbd,#invhot kbd{font:600 11px/1 var(--ek-sans,sans-serif);min-width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;border:1px solid currentColor;padding:0 5px;box-sizing:border-box}
#invbag .pk svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
#invbag .pk b.pop,#invhot .w.pop{animation:invpop .42s cubic-bezier(.2,.9,.3,1.4)}@keyframes invpop{40%{transform:scale(1.07)}}
#invbag .foot{display:flex;justify-content:space-between;margin-top:14px;font:500 11px/1 var(--ek-sans,sans-serif);letter-spacing:.08em;color:var(--ek-ink-3,#8e887d)}
#invbag .foot a{color:var(--ek-acc,#b5541f);cursor:pointer;text-decoration:none}
#invhot{position:fixed;left:50%;bottom:var(--sa-b,18px);transform:translateX(-50%);z-index:24;display:flex;gap:8px;pointer-events:none;transition:opacity .4s}
#invhot .w{position:relative;width:46px;height:46px;border-radius:12px;background:var(--mk-ink,rgba(20,18,16,.55));backdrop-filter:var(--mk-blur);-webkit-backdrop-filter:var(--mk-blur);border:1px solid var(--mk-hair,rgba(255,255,255,.14));color:var(--mk-cream,#f3ead8);
  display:flex;align-items:center;justify-content:center;transition:border-color .25s,box-shadow .25s,transform .25s}
#invhot .w svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;opacity:.92}
#invhot .w kbd{position:absolute;left:-5px;top:-7px;height:17px;min-width:17px;font-size:10px;background:var(--mk-ink-solid,#1a1714);color:var(--mk-cream,#f3ead8);border-color:var(--mk-hair,rgba(255,255,255,.2))}
#invhot .w.on{border-color:var(--mk-gold,#e8b664);box-shadow:0 0 0 1px var(--mk-gold,#e8b664),0 0 14px rgba(232,182,100,.35);transform:translateY(-2px)}
#invhot .w.hand{background:var(--mk-cream,#f3ead8);color:var(--mk-ink-solid,#1a1714)}#invhot .w em{position:absolute;right:-5px;bottom:-7px;font:600 10px/17px var(--ek-sans,sans-serif);font-style:normal;min-width:17px;height:17px;padding:0 4px;box-sizing:border-box;border-radius:6px;text-align:center;background:var(--mk-gold,#e8b664);color:#1a1714}
#invhot .w.empty{opacity:.45}#invhot .w.empty svg{display:none}
#invhot.hide,body:is(.nohud,.menuon,.pausemenu,.cinematic,.intro,.waking,.storyend,.icamon,.tvfull,.dream) #invhot,body:not(.playing) #invhot,body:has(#map.open,#scopeview.on) #invhot{opacity:0}
#invtoast{position:fixed;left:50%;bottom:calc(var(--sa-b,18px) + 64px);transform:translate(-50%,10px);z-index:33;pointer-events:none;opacity:0;transition:opacity .5s,transform .5s;font:italic 400 19px/1.3 var(--ek-serif,serif);color:#f7f4ec;text-shadow:0 0 3px rgba(10,10,14,.8),0 1px 8px rgba(10,10,14,.5)}
#invtoast.on{opacity:1;transform:translate(-50%,0)}
html.touch #invhot{bottom:auto;top:var(--sa-t,14px)}
#invget{position:fixed;left:50%;bottom:calc(var(--sa-b,18px) + 64px);transform:translate(-50%,14px) rotate(-1deg);z-index:33;pointer-events:none;opacity:0;transition:opacity .6s ease,transform .7s cubic-bezier(.2,.9,.3,1.1);
  display:flex;align-items:center;gap:12px;padding:10px 16px 10px 12px;background:var(--ek-sheet,#efebe2);color:var(--ek-ink,#1f1d1a);border-radius:3px;box-shadow:var(--ek-slip,0 6px 18px rgba(0,0,0,.25))}
#invget.on{opacity:1;transform:translate(-50%,0) rotate(-1deg)}
#invget svg{width:34px;height:34px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
#invget b{display:block;font:italic 400 18px/1.15 var(--ek-serif,serif)}#invget small{display:block;margin-top:3px;font:500 10px/1 var(--ek-sans,sans-serif);letter-spacing:.12em;text-transform:uppercase;color:var(--ek-ink-3,#8e887d)}
body:is(.menuon,.pausemenu,.cinematic,.intro,.storyend,.dfilm) #invget{visibility:hidden}
html.touch #invhot{pointer-events:auto}html.touch #invhot .w{cursor:pointer}
`; document.head.appendChild(css);
const bag = document.createElement('div'); bag.id = 'invbag'; bag.setAttribute('aria-hidden', 'true');
bag.innerHTML = `<div class="veil"></div><div class="pg"><h2>Miko's bag</h2><div class="sub">What she carries</div><div class="grid"></div><div class="pk"></div><div class="foot"><span class="keys"></span><a class="all"></a></div></div>`;
document.body.appendChild(bag);
const hot = document.createElement('div'); hot.id = 'invhot'; hot.innerHTML = '<div class="w"></div><div class="w"></div>'; document.body.appendChild(hot);
const tst = document.createElement('div'); tst.id = 'invtoast'; document.body.appendChild(tst);
const getEl = document.createElement('div'); getEl.id = 'invget'; getEl.setAttribute('role', 'status'); document.body.appendChild(getEl);
const grid = bag.querySelector('.grid'), pk = bag.querySelector('.pk'), keysEl = bag.querySelector('.keys'), allEl = bag.querySelector('.all');
const svg = d => `<svg viewBox="0 0 48 48">${d ? d.icon || '' : ''}</svg>`;
/* the key the player pressed, from the code controls.js handed on (J comes in as F15, R as KeyQ...) */
export const phys = code => { const a = ACTIONS.find(q => q[2] === code); return a && keyOf(a[0]) !== code ? keyOf(a[0]) : code; };
const kl = id => keyLabel(keyOf(id)).toUpperCase();
/* a new thing: a small paper card over the pockets, its drawing and its name, a moment, then gone (queued, one at a time) */
const getQ = []; let getT = 0;
function card(id) { getQ.push(id); if (!getT) nextCard(); }
function nextCard() { const id = getQ.shift(); if (!id) { getT = 0; return; } const d = DEFS.get(id); getEl.innerHTML = `${svg(d)}<div><b>${d ? d.name : id}</b><small>In your bag · ${kl('bag')}</small></div>`;
  getEl.classList.add('on'); getT = setTimeout(() => { getEl.classList.remove('on'); getT = setTimeout(nextCard, 600); }, 3800); }
let tT = 0; function toast(name, key) { if (key) tst.innerHTML = `<b>${key}</b> ${name}`; else tst.textContent = name;/* (the key as the prompts' small mark, uiink_prompt.js) */ tst.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => tst.classList.remove('on'), 2600); }
function hint(slot) { if ((document.getElementById('obline') || {}).classList?.contains('on')) return;/* (2026-12-14: the opening's line says it already) */ if (INV.own.size || ORDER.some(has)) toast('to fill your pockets', kl('bag')); else toast('Nothing in your pockets yet'); }
function pop(i) { for (const e of [hot.children[i], pk.children[i]]) if (e) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } }
const owned = () => ids().filter(has);
function paint() {
  const L = owned(), n = Math.max(8, Math.ceil((L.length + 1) / 4) * 4);/* (room in the bag: the empty places show, a faint dot each, uiink.js) */ if (INV.sel >= L.length) INV.sel = Math.max(0, L.length - 1);
  let h = ''; for (let i = 0; i < n; i++) { const id = L[i], d = id && DEFS.get(id), sl = id ? INV.slot.indexOf(id) : -1;
    h += id ? `<div class="it${i === INV.sel ? ' sel' : ''}${INV.fresh.has(id) ? ' new' : ''}" data-i="${i}">${svg(d)}<span>${d.name}</span>${sl >= 0 ? `<i>${kl(sl ? 'tool2' : 'tool1')}</i>` : ''}</div>` : `<div class="it none"></div>`; }
  grid.innerHTML = h;
  pk.innerHTML = [0, 1].map(s => { const id = INV.slot[s], d = id && DEFS.get(id); return `<b data-s="${s}"><kbd>${kl(s ? 'tool2' : 'tool1')}</kbd>${d ? svg(d) + d.name : '<span style="opacity:.5">Empty</span>'}</b>`; }).join('');
  if (document.documentElement.classList.contains('touch')) keysEl.textContent = L.length ? 'Tap a thing to use it' : ''; else keysEl.textContent = L.length ? `Enter to use   ·   ${kl('tool1')} or ${kl('tool2')} to pocket   ·   ${kl('bag')} to close` : `${kl('bag')} to close`;
  allEl.textContent = S.dev ? 'Give all' : '';
  [0, 1].forEach(s => { const w = hot.children[s], id = INV.slot[s], d = id && DEFS.get(id); w.classList.toggle('empty', !d); w.innerHTML = `<kbd>${kl(s ? 'tool2' : 'tool1')}</kbd>${svg(d)}${s === INV.hand && d ? `<em>${kl('tooluse')}</em>` : ''}`; w.classList.toggle('hand', s === INV.hand && !!d); });
  hot.classList.toggle('hide', !INV.slot[0] && !INV.slot[1]); paintOn(); }
function paintOn() { [0, 1].forEach(s => { const d = INV.slot[s] && DEFS.get(INV.slot[s]); hot.children[s].classList.toggle('on', isOn(d)); }); }
/* out of the bag and in use, in one go: into a pocket if it isn't in one (an empty one first, else the second), the bag closes, it starts */
function fromBag(i) { const id = owned()[i], d = id && DEFS.get(id); if (!d) return; INV.sel = i; let s = INV.slot.indexOf(id); if (s < 0) { s = !INV.slot[0] ? 0 : 1; equip(id, s); } pocket(); openBag(false); if (INV.hand === s && !quick(d)) INV.hand = -1; if (!(quick(d) && shown(d))) hold(s); }
grid.addEventListener('pointermove', e => { const it = e.target.closest('.it[data-i]'); if (!it || +it.dataset.i === INV.sel) return; INV.sel = +it.dataset.i; grid.querySelectorAll('.it.sel').forEach(q => q.classList.remove('sel')); it.classList.add('sel'); });
grid.addEventListener('click', e => { const it = e.target.closest('.it[data-i]'); if (it) fromBag(+it.dataset.i); });
pk.addEventListener('click', e => { const b = e.target.closest('b[data-s]'); if (!b) return; const id = owned()[INV.sel]; if (id) { equip(id, +b.dataset.s); pocket(); } });
allEl.addEventListener('click', () => { if (S.dev) { giveAll(); chime(); } });
bag.querySelector('.veil').addEventListener('click', () => openBag(false));

export function openBag(v) { const want = v === undefined ? !INV.open : !!v; if (want === INV.open) return; if (want && !canOpen()) return;
  INV.open = want; bag.classList.toggle('on', want); bag.setAttribute('aria-hidden', want ? 'false' : 'true'); document.body.classList.toggle('bagon', want);
  if (want) { for (const d of DEFS.values()) if (isOn(d) && (d.takes || []).some(t => t === 'paws' || t === 'eyes' || t === 'mouth')) safe(() => d.stop());/* (the ball and the radio carry on) */ try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {} paint(); rustle(); } else { rustle(0.06, 0.16); INV.fresh.clear(); paint(); } }
const canOpen = () => { const c = document.body.classList; return c.contains('playing') && !c.contains('menuon') && !c.contains('pausemenu') && !S.cine && !S.waking && !S.fly && !window.__mikoFly && !(S.busy && S.busy()) && !dreaming() && !(document.getElementById('pcview') || {}).classList?.contains('on'); };
const canUse = () => canOpen() && !S.menuOpen && !S.tvFocus && (!S.homeUI || S.phone);/* (the phone sets homeUI: its own pocket key still puts it away) */

// ---------------------------------------------------------------- keys (capture: the bag has them while it is open)
addEventListener('keydown', e => {
  const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
  const k = e.code, eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (!INV.open && canUse()) for (const d of DEFS.values()) if (d.key && isOn(d) && safe(() => d.key(e, phys(k)))) return eat();/* (a tool in use has first say: the recorder's notes, the synth's keys) */
  if (k === 'F15') { if (!e.repeat) openBag(); return eat(); }
  if (INV.open) {
    const L = owned(), n = L.length;
    if (k === 'Escape' || k === 'KeyC') { openBag(false); return eat(); }
    if ((k === 'F13' || k === 'F14') && !e.repeat) { const id = L[INV.sel]; if (id) { equip(INV.slot[k === 'F13' ? 0 : 1] === id ? null : id, k === 'F13' ? 0 : 1); pocket(); } return eat(); }
    const d = /^(ArrowRight|KeyD)$/.test(k) ? 1 : /^(ArrowLeft|KeyA)$/.test(k) ? -1 : /^(ArrowDown|KeyS)$/.test(k) ? 4 : /^(ArrowUp|KeyW)$/.test(k) ? -4 : 0;
    if (d && n) { INV.sel = Math.max(0, Math.min(n - 1, INV.sel + d)); tone(1320, 0, 0.04, 0.02, 'triangle'); paint(); }
    if (/^(Enter|NumpadEnter|Space|KeyX)$/.test(k) && !e.repeat) fromBag(INV.sel); else if (/^Digit[1-9]$/.test(k) && !e.repeat && +k[5] <= n) fromBag(+k[5] - 1);
    if (k === 'KeyG' && S.dev && !e.repeat) { giveAll(); chime(); }
    return eat();/* (she waits while you look) */ }
  if ((k === 'F13' || k === 'F14') && !e.repeat) { if (canUse()) { hold(k === 'F14' ? 1 : 0); eat(); } }
  if (k === 'KeyC' && !e.repeat && canUse()) { const id = inHand(), d = id && DEFS.get(id); if (d && isOn(d) && !(id === 'phone' && S.phone)) { hold(INV.hand); return eat(); } }/* (the phone open keeps its own keys) *//* (2026-12-14: C puts the thing in use away, stopped; otherwise C is the sneak) */
  if (isUseKey(k) && !inBed()) { if (e.repeat) { if (inHand()) eat(); return; } INV.useDown = true;/* (held: a tool may wait for the let go, the radio's stations) */ if (canUse() && act()) eat(); }
}, true);
addEventListener('keyup', e => { for (const d of DEFS.values()) if (d.keyup) safe(() => d.keyup(e, phys(e.code)));/* (never eaten: a walk key let go reaches main.js) */
  if (!isUseKey(e.code)) return; INV.useDown = false; const id = inHand(), d = id && DEFS.get(id); if (d && d.up) safe(() => d.up()); });

window.__mikoInv = { refresh: () => paint(), give, has, equip, register, take, giveAll, use, useItem, hold, act, inHand, onUse, isActive, open: openBag, list: () => owned().map(id => ({ id, name: DEFS.get(id).name, slot: INV.slot.indexOf(id) })), INV, DEFS, SPARE };
{ const dbg = () => { if (window.__miko && window.__miko.dbg) window.__miko.dbg.giveAll = () => { giveAll(); chime(); return owned(); }; else setTimeout(dbg, 1500); }; dbg(); }/* (dev: every thing in the bag) */
/* touch: a tap on a pocket uses it, a long press opens the bag */
hot.addEventListener('pointerdown', e => { const w = e.target.closest('.w'); if (!w) return; e.preventDefault(); e.stopPropagation(); const s = [...hot.children].indexOf(w), t0 = performance.now();
  const up = () => { removeEventListener('pointerup', up, true); if (performance.now() - t0 > 450) openBag(true); else if (canUse()) { if (s === INV.hand && inHand()) act(); else hold(s); } };/* (the pocket in hand: a tap uses it; the other: in hand) */ addEventListener('pointerup', up, true); });
paint();
// the tools (each registers itself); what she holds and how (tools/held.js) first
import('./tools/held.js'); import('./tools/camera.js'); import('./tools/telescope.js'); import('./tools/radio.js'); import('./tools/recorder.js'); import('./tools/ball.js'); import('./tools/frisbee.js'); import('./tools/synth.js'); import('./tools/phone.js'); import('./tools/skateboard.js'); import('./tools/kite.js'); import('./tools/lantern.js');
