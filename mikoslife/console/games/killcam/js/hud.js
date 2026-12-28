// What was added on top of the match without touching it: the small map, the streak, the line that says where you are, medals,
// the card of whoever fired in a killcam, and the watch on challenges.
import { mapOf } from './data.js';
import { KINDS } from './snipers.js';
import { emblem, plate, person, called, badge, rankOf, glyph, fresh } from './callsign.js';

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
  let on = null, was = '', shown = -1, introT = 0, full = '', chk = 0, said = 0;
  // the map: only outlines of what stands there, drawn once per place, turning under a yellow arrow
  let plan = null, planOf = null; const PX = 6; // pixels to a metre
  function outline(w) {
    planOf = w; const H = w.layout.half || 32, n = Math.round((H * 2 + 4) * PX), c = document.createElement('canvas'); c.width = c.height = n; const y = c.getContext('2d'), L = [...w.boxes.filter((b) => !b.bound && b.kind !== 'ground' && b.max.y > 0.55 && b.max.x - b.min.x < H * 1.9 && b.min.y < 9), ...w.ramps].sort((p, q) => p.max.y - q.max.y), o = (H + 2) * PX;
    const r = (b, g) => y.rect(b.min.x * PX + o - g, b.min.z * PX + o - g, (b.max.x - b.min.x) * PX + g * 2, (b.max.z - b.min.z) * PX + g * 2); y.fillStyle = 'rgba(196,226,220,.3)'; y.fillRect(0, 0, n, n);
    y.beginPath(); for (const b of L) r(b, 1.6); y.fillStyle = 'rgba(240,251,247,.95)'; y.fill(); for (const b of L) { y.beginPath(); r(b, 0); y.globalCompositeOperation = 'destination-out'; y.fillStyle = '#000'; y.fill(); y.globalCompositeOperation = 'source-over'; const k = Math.min(1, b.max.y / 6); y.fillStyle = `rgba(${150 - 40 * k | 0},${196 - 46 * k | 0},${190 - 40 * k | 0},.62)`; y.fill(); }
    y.strokeStyle = 'rgba(240,251,247,.95)'; y.lineWidth = 4; y.strokeRect(2 * PX, 2 * PX, n - 4 * PX, n - 4 * PX); plan = c; return plan;
  }
  function map(d) {
    const p = d.player, w = d.world; if (!w || !w.layout) return; if (planOf !== w) outline(w); const R = 220, s = 440 / Math.max(44, (w.layout.half || 32) * 0.8) / PX, o = plan.width / 2; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 440, 440);
    x.translate(R, R + 40); x.rotate(p.yaw); x.scale(s, s); x.drawImage(plan, -o - p.pos.x * PX, -o - p.pos.z * PX);
    const m = d.match; if (m) for (const b of m.bots) { const mate = b.team === 0 && game.opts.match.kind === 'team', loud = d.now - (b.shotAt ?? -9) < 1.4; if (!b.alive || !(mate || loud)) continue; x.fillStyle = mate ? '#8ee05c' : '#f0604c'; x.strokeStyle = 'rgba(8,12,13,.7)'; x.lineWidth = 1.5; x.beginPath(); x.arc((b.pos.x - p.pos.x) * PX, (b.pos.z - p.pos.z) * PX, 11 / s, 0, 6.29); x.fill(); x.stroke(); }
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
  addEventListener('kc:kill', (e) => { const q = person(profile, e.detail); killE.innerHTML = `<span>You hit</span><div><img class="e" src="${emblem(q.emblem)}" alt="" /><p><img src="${plate(q.card)}" alt="" /><b>${called(q)}</b></p></div>`; killE.classList.remove('on'); void killE.offsetWidth; killE.classList.add('on'); });
  function streak(n) { if (n === shown) return; shown = n; streakE.innerHTML = [[3, 'bolt'], [5, 'star'], [10, 'skull']].map(([k, g]) => `<span class="${n >= k ? 'on' : ''}"><img src="${glyph(g, n >= k ? '#14181a' : '#e9efe6')}" alt="" /><b>${k}</b></span>`).join('') + `<i style="width:${Math.min(1, n / 10) * 100}%"></i>`; }
  return {
    frame(dt) {
      const d = game.debug, mode = game.mode, play = mode === 'play' || mode === 'paused';
      if (mode !== was) {
        if (mode === 'play' && game.opts !== on) { const o = on = game.opts, c = o.contract, m = o.match; introT = m ? 7 : 4.2; said = 0; full = [mapOf(d.world.id).name, c ? (c.nightly ? `Tonight. ${c.name}` : c.name) : m ? KINDS[m.kind].name : 'Session', c ? c.line : m ? `First to ${KINDS[m.kind].limit}` : 'Two and a half minutes']; shown = -1; if (m) $('#m-em').src = emblem(profile.emblem); killE.classList.remove('on'); streakE.classList.toggle('on', !!m); }
        if (mode === 'killcam') { const who = $('#kc-who').textContent, q = person(profile, who === profile.name ? '' : who); plateE.innerHTML = `<img class="em" src="${emblem(q.emblem)}" alt="" /><div><img class="pl" src="${plate(q.card)}" alt="" /><b>${called(q)}</b></div><span>${badge(rankOf(q.level).i)}<b>${q.level}</b></span>`; }
        was = mode; }
      if (!play) return;
      if (mode === 'play') { map(d); compass(d.player.yaw); } if (d.match) streak(d.match.you.streak || 0);
      if (introT > 0 && mode === 'play') { introT -= dt; const n = Math.floor(((game.opts.match ? 7 : 4.2) - introT) * 34); if (n !== said) { said = n; let k = n; intro.innerHTML = full.map((t, i) => { const s = t.slice(0, Math.max(0, k)); k -= t.length; return `<${i ? 'span' : 'b'}>${s.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</${i ? 'span' : 'b'}>`; }).join(''); } intro.style.opacity = Math.min(1, introT / 0.5); if (introT <= 0) intro.innerHTML = ''; }
      if ((chk += dt) > 1) { chk = 0; challenges(); }
    },
    challenges,
  };
  function challenges() { for (const c of fresh(profile)) { profile.save(); menu.announce({ icon: `<img src="${plate(c.id)}" alt="" />`, head: 'Challenge complete', title: c.name, sub: c.text }); } }
}
