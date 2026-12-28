// What was added on top of the match without touching it: the small map, the streak, the line that says where you are, medals,
// the card of whoever fired in a killcam, and the watch on challenges.
import { mapOf } from './data.js';
import { KINDS } from './snipers.js';
import { STREAKS } from './loadout.js';
import { pad } from './pad.js';
import { plate, emTag, plTag, wearing, person, called, badge, rankOf, glyph, fresh } from './callsign.js';
import { cheer } from './live.js';

const $ = (s) => document.querySelector(s);
const MEDAL = [[/^Double/, 'double'], [/^Triple/, 'star'], [/^Four/, 'crown'], [/five|5 in a row|10 in a row/i, 'skull'], [/^Time/, 'clapper']];
export const medal = (t) => { const m = MEDAL.find((q) => q[0].test(t)); return `<img src="${glyph(m ? m[1] : 'scope', '#f4d24c')}" alt="" />`; };

// what did it, as an outline between two names
const MARKS = { long: '0 0 74 20|M1 9h25l3-2h12l2 2h9l6 2 12 0 3 1v6l-13-2-5-1-3 5h-5l1-5h-9l-1 3h-5v-3H27l-1-2H1zM26 3h20v3H26z', pin: '0 0 44 22|M1 8h20l2-2h13l5 2v5l-3 1 3 7h-8l-3-7h-7l-3 1H1zM21 14h7l-2 4h-4z', blade: '0 0 46 18|M1 13C10 5 21 3 30 5v8zM31 4h3v11h-3zM35 7h9l1 4h-10z', disc: '0 0 24 24|M12 1a11 11 0 100 22 11 11 0 000-22zM12 9a3 3 0 110 6 3 3 0 010-6z' }, GUN = { 'Pin Drop': 'pin', Hummingbird: 'pin', 'Paper Rose': 'blade', Rose: 'blade', Vinyl: 'disc' };
export const gunMark = (name) => { const [v, d] = MARKS[GUN[name] || 'long'].split('|'); return `<svg class="gm" viewBox="${v}" aria-label="${name}"><path d="${d}"/></svg>`; };
const UPARROW = '<svg viewBox="0 0 56 48" aria-hidden="true"><path class="b" d="M24 24h28v20H24zM24 24l5-6h27l-4 6M52 44l4-5V18"/><path class="a" d="M13 4l11 13h-6v24H8V17H2z"/></svg>';
export const askClimb = (pad) => `Press ${pad ? '<kbd class="pd A">A</kbd>' : '<kbd>Space</kbd>'} to ${UPARROW}`;

export function createHud({ game, profile, menu }) {
  const cv = $('#mini canvas'), x = cv.getContext('2d'), streakE = $('#streak'), intro = $('#intro'), plateE = $('#kc-plate'); cv.width = cv.height = 440; const comp = $('#w-comp').getContext('2d'), killE = $('#m-kill');
  let on = null, was = '', introT = 0, full = '', chk = 0, said = 0;
  // the map: only outlines of what stands there, drawn once per place, turning under a yellow arrow
  let plan = null, planOf = null, focus = null; const PX = 6; // pixels to a metre
  const floors = new Map(); let level = 0, roofed = false; // where there is a roof over most of it the map is cut at chest height, on the floor you stand on
  function planFor(d) {
    const w = d.world, p = d.player; if (planOf !== w) { floors.clear(); level = Math.round(p.pos.y); outline(w, level); floors.set(level, plan); return; }
    if (!roofed || Math.abs(p.pos.y - level) < 1.3 || Math.abs(p.vel.y) > 0.5) return; level = Math.round(p.pos.y); const f = focus; if (floors.has(level)) plan = floors.get(level); else { outline(w, level); floors.set(level, plan); } focus = f;
  }
  function outline(w, y0) {
    planOf = w; const H = w.layout.half || 32, n = Math.round((H * 2 + 4) * PX), c = document.createElement('canvas'); c.width = c.height = n; const y = c.getContext('2d'), over = w.boxes.reduce((v, b) => v + (!b.bound && b.min.y > 2.2 ? (Math.min(H, b.max.x) - Math.max(-H, b.min.x)) * (Math.min(H, b.max.z) - Math.max(-H, b.min.z)) : 0), 0) > H * H * 1.6, L = [...w.boxes.filter((b) => !b.bound && b.kind !== 'ground' && b.max.x - b.min.x < H * 1.9 && (over ? b.max.y > y0 + 0.55 && b.min.y < y0 + 1.6 : b.max.y > 0.55 && b.min.y < 9)), ...w.ramps.filter((b) => !over || (b.max.y > y0 + 0.55 && b.min.y < y0 + 1.6))].sort((p, q) => p.max.y - q.max.y), o = (H + 2) * PX;
    const r = (b, g) => y.rect(b.min.x * PX + o - g, b.min.z * PX + o - g, (b.max.x - b.min.x) * PX + g * 2, (b.max.z - b.min.z) * PX + g * 2); y.fillStyle = 'rgba(196,226,220,.3)'; y.fillRect(0, 0, n, n);
    y.beginPath(); for (const b of L) r(b, 1.6); y.fillStyle = 'rgba(240,251,247,.95)'; y.fill(); for (const b of L) { y.beginPath(); r(b, 0); y.globalCompositeOperation = 'destination-out'; y.fillStyle = '#000'; y.fill(); y.globalCompositeOperation = 'source-over'; const k = Math.min(1, Math.max(0, b.max.y - (over ? y0 : 0)) / 6); y.fillStyle = `rgba(${150 - 40 * k | 0},${196 - 46 * k | 0},${190 - 40 * k | 0},.62)`; y.fill(); }
    y.strokeStyle = 'rgba(240,251,247,.95)'; y.lineWidth = 4; y.strokeRect(2 * PX, 2 * PX, n - 4 * PX, n - 4 * PX); plan = c; focus = null; roofed = over; return plan;
  }
  // who is where. A dot is on your floor, a triangle pointing up is above you, one pointing down is below
  const FLOOR = 1.7;
  function marks(x, d, at, turn, z) {
    const p = d.player, m = d.match, S = d.streaks, put = (px, py, dy, col, r, a = 1, yaw = null) => {
      const h = dy > FLOOR ? -1 : dy < -FLOOR ? 1 : 0; x.save(); x.translate(px, py); x.globalAlpha = a; x.fillStyle = col; x.strokeStyle = 'rgba(8,12,13,.85)'; x.lineWidth = 5 * z; x.lineJoin = 'round'; x.beginPath();
      if (yaw !== null) { x.save(); x.rotate(turn - yaw); x.moveTo(0, -20 * z); x.lineTo(14 * z, 14 * z); x.lineTo(0, 6 * z); x.lineTo(-14 * z, 14 * z); x.closePath(); x.restore(); } else if (h) { const q = r * 1.55 * z; x.moveTo(0, h * q); x.lineTo(q, -h * q * 0.75); x.lineTo(-q, -h * q * 0.75); x.closePath(); } else x.arc(0, 0, r * z, 0, 6.29); x.stroke(); x.fill();
      if (h && yaw !== null) { const o = h * 30 * z; x.beginPath(); x.moveTo(-9 * z, o); x.lineTo(0, o + h * 8 * z); x.lineTo(9 * z, o); x.lineWidth = 9 * z; x.stroke(); x.lineWidth = 4 * z; x.strokeStyle = '#fff'; x.stroke(); } x.restore(); };
    if (m) for (const b of m.bots) { const mate = b.team === 0 && game.opts.match.kind === 'team', q = !mate && S ? S.shows(b, d.now) : null, loud = d.now - (b.shotAt ?? -9) < 1.4 && !b.hush; if (!b.alive || !(mate || loud || q)) continue; put(...at(q ? q.x : b.pos.x, q ? q.z : b.pos.z), b.pos.y - p.pos.y, mate ? '#8ee05c' : '#f0604c', 11, q && !loud ? q.a : 1, q && q.dir ? q.yaw : null); }
    if (S) { const dot = (o, col, r) => put(...at(o.x, o.z), o.y - p.pos.y, col, r); for (const c of S.decoys) if (c.alive) dot(c.pos, '#f3e36a', 8); if (S.drop && !S.drop.open) dot(S.drop.p, '#ffd35c', 13); if (S.T.sniff > 0) dot(S.miko.pos, '#e8a86a', 9); }
  }
  // the whole place, north up, on M. You can walk while it is open
  const bigE = $('#big'), bx = $('#big canvas').getContext('2d'); let big = false;
  function openBig(v = !big) { big = v; bigE.classList.toggle('on', v); if (v) $('#big b').textContent = mapOf(game.debug.world.id).name; }
  function bigMap(d) {
    const p = d.player, w = d.world; if (!w || !w.layout) return; planFor(d); if (!focus) { const v = d.match && d.match.nav, H = w.layout.half || 32; let a = 1e9, b = -1e9, c = 1e9, e = -1e9; if (v) for (const i of v.good) { a = Math.min(a, v.X[i]); b = Math.max(b, v.X[i]); c = Math.min(c, v.Z[i]); e = Math.max(e, v.Z[i]); } if (b < a) { a = c = -H; b = e = H; } focus = { x: (a + b) / 2, z: (c + e) / 2, r: Math.min(H + 2, Math.max(b - a, e - c) / 2 + 3) }; } // only the part you can walk in
    const N = 1200, k = N / (focus.r * 2 * PX), at = (X, Z) => [N / 2 + (X - focus.x) * PX * k, N / 2 + (Z - focus.z) * PX * k], [px, pz] = at(-(w.layout.half || 32) - 2, -(w.layout.half || 32) - 2); bx.setTransform(1, 0, 0, 1, 0, 0); bx.clearRect(0, 0, N, N); bx.drawImage(plan, px, pz, plan.width * k, plan.height * k); marks(bx, d, at, 0, 1.35);
    const [X, Y] = at(p.pos.x, p.pos.z); bx.save(); bx.translate(X, Y); bx.rotate(-p.yaw); bx.fillStyle = '#f3e36a'; bx.strokeStyle = 'rgba(8,12,13,.85)'; bx.lineWidth = 7; bx.lineJoin = 'round'; bx.beginPath(); bx.moveTo(0, -30); bx.lineTo(20, 22); bx.lineTo(0, 10); bx.lineTo(-20, 22); bx.closePath(); bx.stroke(); bx.fill(); bx.restore();
  }
  function map(d) {
    const p = d.player, w = d.world; if (!w || !w.layout) return; planFor(d); const R = 220, s = 440 / Math.max(44, (w.layout.half || 32) * 0.8) / PX, o = plan.width / 2; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 440, 440);
    x.translate(R, R + 40); x.rotate(p.yaw); x.scale(s, s); x.drawImage(plan, -o - p.pos.x * PX, -o - p.pos.z * PX);
    if (d.streaks && d.streaks.T.uav > 0) { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = 'rgba(120,240,190,.3)'; const h = 470 - d.streaks.sweep / 2.2 * 500; x.fillRect(0, h, 440, 26); x.fillStyle = 'rgba(190,255,225,.85)'; x.fillRect(0, h, 440, 3); }
    x.setTransform(1, 0, 0, 1, 0, 0); const c = Math.cos(p.yaw), n = Math.sin(p.yaw), k = s * PX; marks(x, d, (X, Z) => { X = (X - p.pos.x) * k; Z = (Z - p.pos.z) * k; return [R + X * c - Z * n, R + 40 + X * n + Z * c]; }, p.yaw, 1);
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#f3e36a'; x.strokeStyle = 'rgba(8,12,13,.75)'; x.lineWidth = 4; x.beginPath(); x.moveTo(R, R + 14); x.lineTo(R + 19, R + 62); x.lineTo(R, R + 50); x.lineTo(R - 19, R + 62); x.closePath(); x.stroke(); x.fill();
  }
  // the ring in the corner: north, east, south, west go round as you turn
  let cyaw = 9; const PT = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  function compass(yaw) {
    if (Math.abs(yaw - cyaw) < 0.004) return; cyaw = yaw; const c = comp, X = 168, Y = 168, r = 78; c.clearRect(0, 0, 260, 260); c.lineWidth = 2.5; c.strokeStyle = 'rgba(228,243,238,.8)'; c.shadowColor = 'rgba(8,12,13,.8)'; c.shadowBlur = 5; c.beginPath(); c.arc(X, Y, r, 0, 6.29); c.stroke(); c.lineWidth = 1.2; c.globalAlpha = 0.5; c.beginPath(); c.arc(X, Y, r - 17, 0, 6.29); c.stroke();
    for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2 + yaw - Math.PI / 2, l = i % 4 ? 5 : 11; c.globalAlpha = i % 4 ? 0.5 : 0.95; c.lineWidth = i % 4 ? 1.5 : 2.5; c.beginPath(); c.moveTo(X + Math.cos(a) * r, Y + Math.sin(a) * r); c.lineTo(X + Math.cos(a) * (r - l), Y + Math.sin(a) * (r - l)); c.stroke(); }
    c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + yaw - Math.PI / 2; c.globalAlpha = i % 2 ? 0.6 : 1; c.fillStyle = i === 0 ? '#f3e36a' : '#e4f3ee'; c.font = `700 ${i % 2 ? 17 : 27}px ${getComputedStyle(document.body).fontFamily}`; c.fillText(PT[i], X + Math.cos(a) * (r - 32), Y + Math.sin(a) * (r - 32)); }
    c.globalAlpha = 1; c.fillStyle = '#f3e36a'; c.beginPath(); c.moveTo(X, Y - r + 6); c.lineTo(X - 8, Y - r - 12); c.lineTo(X + 8, Y - r - 12); c.closePath(); c.fill();
  }
  addEventListener('kc:kill', (e) => { cheer(); const q = person(profile, e.detail); killE.innerHTML = `<span>You hit</span><div>${emTag(q.emblem, 'e')}<p>${plTag(q.card, 'k')}<b>${called(q)}</b></p></div>`; killE.classList.remove('on'); void killE.offsetWidth; killE.classList.add('on'); });
  // the three you picked, and the nuke once it is near. A key cap means it is yours to press
  let sig = '', cells = []; const PADK = ['◀', '▼', '▶', '▲'];
  function streak(S) {
    if (!S) return; const n = S.n, l = S.keys.filter((k, i) => i < 3 || n >= 12 || S.ready.nuke), k0 = l.map((k) => `${k}${S.ready[k]}${S.T[k] > 0 ? 1 : 0}`).join() + n + pad.active + S.armed; if (k0 !== sig) { sig = k0;
      streakE.innerHTML = [...l].reverse().map((k) => { const i = S.keys.indexOf(k), r = S.ready[k] > 0, on = S.T[k] > 0 || (k === 'rewind' && S.armed), c = S.cost(k); return `<span class="${r ? 'on' : on ? 'run' : c <= n ? 'gone' : ''} ${k}" data-k="${k}">${r ? `<kbd>${pad.active ? PADK[i] : i + 4}</kbd>` : `<b>${on || c <= n ? '' : c - n}</b>`}<img src="${glyph(STREAKS[k].icon, r ? '#14181a' : '#e9efe6')}" alt="${STREAKS[k].name}" /><i style="--k:${r ? 1 : Math.min(1, n / c)}"></i></span>`; }).join(''); cells = [...streakE.children].filter((e) => S.T[e.dataset.k] > 0); }
    for (const e of cells) { const k = e.dataset.k; e.lastChild.style.setProperty('--k', Math.max(0, S.T[k] / S.LONG[k]).toFixed(2)); }
  }
  return {
    frame(dt) {
      const d = game.debug, mode = game.mode, play = mode === 'play' || mode === 'paused';
      if (mode !== was) {
        if (mode === 'play' && game.opts !== on) { const o = on = game.opts, c = o.contract, m = o.match; introT = m ? 7 : 4.2; said = 0; full = [mapOf(d.world.id).name, c ? (c.nightly ? `Tonight. ${c.name}` : c.name) : m ? KINDS[m.kind].name : 'Session', c ? c.line : m ? `First to ${KINDS[m.kind].limit}` : 'Two and a half minutes']; sig = ''; if (m) $('#m-em').innerHTML = emTag(wearing(profile).emblem, 'mi', true); killE.classList.remove('on'); streakE.classList.toggle('on', !!m); }
        if (mode === 'killcam') { const who = $('#kc-who').textContent, q = person(profile, who === profile.name ? '' : who); plateE.innerHTML = `${emTag(q.emblem, 'em', q.me)}<div>${plTag(q.card, 'pl', q.me)}<b>${called(q)}</b></div><span>${badge(rankOf(q.level).i)}<b>${q.level}</b></span>`; }
        was = mode; }
      if (big && (mode !== 'play' || d.player.dead)) openBig(false); if (!play) return; if (mode === 'play' && pad.hit.rs) openBig();
      if (mode === 'play') { map(d); compass(d.player.yaw); if (big) bigMap(d); } if (d.match) streak(d.streaks);
      if (introT > 0 && mode === 'play') { introT -= dt; const n = Math.floor(((game.opts.match ? 7 : 4.2) - introT) * 34); if (n !== said) { said = n; let k = n; intro.innerHTML = full.map((t, i) => { const s = t.slice(0, Math.max(0, k)); k -= t.length; return `<${i ? 'span' : 'b'}>${s.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</${i ? 'span' : 'b'}>`; }).join(''); } intro.style.opacity = Math.min(1, introT / 0.5); if (introT <= 0) intro.innerHTML = ''; }
      if ((chk += dt) > 1) { chk = 0; challenges(); }
    },
    challenges, big: () => { if (game.mode !== 'play') return false; openBig(); return true; },
  };
  function challenges() { for (const c of fresh(profile)) { profile.save(); menu.announce({ icon: `<img src="${plate(c.id)}" alt="" />`, head: 'Challenge complete', title: c.name, sub: c.text }); } }
}
