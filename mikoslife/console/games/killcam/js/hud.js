// What was added on top of the match without touching it: the small map, the streak, the line that says where you are, medals,
// the card of whoever fired in a killcam, and the watch on challenges.
import { mapOf } from './data.js';
import { KINDS } from './snipers.js';
import { ARENA } from './layouts.js';
import { emblem, plate, person, called, badge, rankOf, glyph, fresh } from './callsign.js';

const $ = (s) => document.querySelector(s), mpx = () => 512 / (ARENA * 2 + 2.56); // the overhead picture: 512 px across, 1.28 m past each edge
const MEDAL = [[/^Double/, 'double'], [/^Triple/, 'star'], [/^Four/, 'crown'], [/five|5 in a row|10 in a row/i, 'skull'], [/^Time/, 'clapper']];
export const medal = (t) => { const m = MEDAL.find((q) => q[0].test(t)); return `<img src="${glyph(m ? m[1] : 'scope', '#f4d24c')}" alt="" />`; };

export function createHud({ game, profile, menu }) {
  const cv = $('#mini canvas'), x = cv.getContext('2d'), streakE = $('#streak'), intro = $('#intro'), plateE = $('#kc-plate'), pics = {}; cv.width = cv.height = 220;
  let on = null, was = '', shown = -1, introT = 0, full = '', chk = 0, said = 0;
  const pic = (id) => { if (!pics[id]) { const i = pics[id] = new Image(); i.src = `art/map_${id}.jpg`; } return pics[id]; };
  function map(d) {
    const p = d.player, id = d.world.id, im = pic(id); if (!im.complete || !im.naturalWidth) return; const M_PX = mpx(), R = 110, s = 220 / 40 / M_PX; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#10161a'; x.fillRect(0, 0, 220, 220);
    x.translate(R, R + 26); x.rotate(p.yaw); x.scale(s, s); x.drawImage(im, -256 - p.pos.x * M_PX, -256 - p.pos.z * M_PX);
    const m = d.match; if (m) for (const b of m.bots) if (b.team === 0 && game.opts.match.kind === 'team' && b.alive) { x.fillStyle = '#9fd36a'; x.beginPath(); x.arc((b.pos.x - p.pos.x) * M_PX, (b.pos.z - p.pos.z) * M_PX, 5.5 / s / 1.2, 0, 6.29); x.fill(); }
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#f4d24c'; x.strokeStyle = 'rgba(0,0,0,.8)'; x.lineWidth = 3; x.beginPath(); x.moveTo(R, R + 12); x.lineTo(R + 10, R + 38); x.lineTo(R, R + 31); x.lineTo(R - 10, R + 38); x.closePath(); x.stroke(); x.fill();
  }
  function streak(n) { if (n === shown) return; shown = n; streakE.innerHTML = [[3, 'bolt'], [5, 'star'], [10, 'skull']].map(([k, g]) => `<span class="${n >= k ? 'on' : ''}"><img src="${glyph(g, n >= k ? '#14181a' : '#e9efe6')}" alt="" /><b>${k}</b></span>`).join('') + `<i style="width:${Math.min(1, n / 10) * 100}%"></i>`; }
  return {
    frame(dt) {
      const d = game.debug, mode = game.mode, play = mode === 'play' || mode === 'paused';
      if (mode !== was) {
        if (mode === 'play' && game.opts !== on) { const o = on = game.opts, c = o.contract, m = o.match; introT = 4.2; said = 0; full = [mapOf(d.world.id).name, c ? (c.nightly ? `Tonight. ${c.name}` : c.name) : m ? KINDS[m.kind].name : 'Session', c ? c.line : m ? `First to ${KINDS[m.kind].limit}` : 'Two and a half minutes']; pic(d.world.id); shown = -1; streakE.classList.toggle('on', !!m); }
        if (mode === 'killcam') { const who = $('#kc-who').textContent, q = person(profile, who === profile.name ? '' : who); plateE.innerHTML = `<img class="em" src="${emblem(q.emblem)}" alt="" /><div><img class="pl" src="${plate(q.card)}" alt="" /><b>${called(q)}</b></div><span>${badge(rankOf(q.level).i)}<b>${q.level}</b></span>`; }
        was = mode; }
      if (!play) return;
      if (mode === 'play') map(d); if (d.match) streak(d.match.you.streak || 0);
      if (introT > 0 && mode === 'play') { introT -= dt; const n = Math.floor((4.2 - introT) * 34); if (n !== said) { said = n; let k = n; intro.innerHTML = full.map((t, i) => { const s = t.slice(0, Math.max(0, k)); k -= t.length; return `<${i ? 'span' : 'b'}>${s.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</${i ? 'span' : 'b'}>`; }).join(''); } intro.style.opacity = Math.min(1, introT / 0.5); if (introT <= 0) intro.innerHTML = ''; }
      if ((chk += dt) > 1) { chk = 0; challenges(); }
    },
    challenges,
  };
  function challenges() { for (const c of fresh(profile)) { profile.save(); menu.announce({ icon: `<img src="${plate(c.id)}" alt="" />`, head: 'Challenge complete', title: c.name, sub: c.text }); } }
}
