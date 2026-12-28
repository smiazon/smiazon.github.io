// The photo booth: draws a figure (or a few) for the menus with the same painter as the pitch and hands back a flat picture.
// It borrows the game's own canvas between two frames. Pictures that do not move are kept.
import * as THREE from 'three';
import { Figures, SPECIES } from './puppets.js';
import { joints, NJ, mixPose, ZERO, idlePose, actPose } from './pose.js';
import { JOYS } from './joy.js';
import { DANCES } from './dance.js';
import { holder } from './rig.js';
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50), scene = new THREE.Scene(), Jt = Array.from({ length: 8 }, () => new Float64Array(NJ * 3)), P = { ...ZERO }, P2 = { ...ZERO };
let F = null, R = null; const kept = new Map();
export function openBooth(renderer) { R = renderer; F = new Figures(renderer); scene.add(F.mesh); }
/** men: [{look, kit, num, gk, pose, t, u, yaw, x, z, mood, boot}], view: {h metres shown, y middle, x} -> drawn into ctx at 0,0,w,h */
export function shoot(ctx, w, h, men, view = {}) {
  const H = view.h || 2.4, asp = w / h, cw = R.domElement.width, ch = R.domElement.height, pw = Math.min(w, cw), ph = Math.min(h, ch); cam.top = H / 2; cam.bottom = -H / 2; cam.right = H / 2 * asp; cam.left = -cam.right; const pit = view.pitch ?? 0.07; cam.position.set(view.x || 0, (view.y ?? 1) + 10 * Math.sin(pit), 10 * Math.cos(pit)); cam.lookAt(view.x || 0, view.y ?? 1, 0); cam.updateProjectionMatrix();
  F.u.uLine.value = view.line ?? 0.017; F.begin(cam); men.forEach((m, i) => { P.spin = 0; idlePose(P, m.t ?? 1); if (m.fn) m.fn(P); else if (m.pose) { actPose(P, { type: m.pose, foot: 1, power: 0.9, ...(m.a || {}) }, m.u ?? 0.4, m.t ?? 1); if (m.mix > 0) { const sp = P.spin; idlePose(P2, m.t2 ?? 1); actPose(P2, { type: m.from, foot: 1, power: 0.9 }, 0.5, m.t2 ?? 1); mixPose(P, P2, m.mix); P.spin = sp * (1 - m.mix); } } if (m.tilt) P.tiltH += m.tilt; if (m.sway) { const w = m.sway; P.roll += w * 0.02; P.tiltH -= w * 0.05; P.armLs += w * 0.05; P.armRs -= w * 0.05; P.elbowL -= Math.abs(w) * 0.05; P.elbowR -= Math.abs(w) * 0.05; } const S = SPECIES[m.look.sp]; const yw = (m.yaw ?? 0.5) + (P.spin || 0); joints(P, yw, S, Jt[i]); F.man(m.look, Jt[i], m.x || 0, m.y || 0, m.z || 0, yw, { kit: m.kit, num: m.num, gk: m.gk, glove: m.glove, mood: m.mood || 'calm', time: m.t ?? 1, slot: (m.slot ?? i) % 8, boot: m.boot, look: m.look2 ?? 0, noShadow: true }); }); { const k = men[0]?.pose || '', c = !men[0]?.mix && (k[0] === 'c' ? JOYS : k[0] === 'd' ? DANCES : null)?.[k.slice(2)]; if (c?.props && k[1] === '_') { const H = men.map((m, i) => holder({ J: Jt[i], x: m.x || 0, y: m.y || 0, z: m.z || 0, yaw: m.yaw ?? 0.5, S: SPECIES[m.look.sp], kit: m.kit })); F.things(c.props(men[0].t ?? 1, c.go ? H : H[0])); } } if (view.ball) F.ball(view.ball[0], view.ball[1], view.ball[2], 0.115, view.ball[3] || new THREE.Quaternion(0.3, 0.2, 0.1, 0.9).normalize(), '#fbfaf4', '#22202a'); F.end();
  const old = R.getRenderTarget(), pr = R.getPixelRatio(), ac = R.autoClear; R.setRenderTarget(null); R.setClearColor(0x000000, 0); R.setViewport(0, 0, pw / pr, ph / pr); R.setScissor(0, 0, pw / pr, ph / pr); R.setScissorTest(true); R.autoClear = true; R.render(scene, cam); R.setScissorTest(false); R.setViewport(0, 0, cw / pr, ch / pr); R.autoClear = ac; R.setRenderTarget(old);
  ctx.clearRect(0, 0, w, h); ctx.drawImage(R.domElement, 0, ch - ph, pw, ph, 0, 0, w, h);
}
/** the picture for a card: head and shoulders, kept */
export function portrait(p, kit, size = 256, o = {}) {
  const k = [p.id, p.look.sp, p.look.coat, p.look.style, p.look.tint, kit.c1, kit.c2, kit.pattern, kit.num, kit.trim, kit.crest, size, o.mood, o.yaw, o.full].join('|'); if (kept.has(k)) return kept.get(k); const c = document.createElement('canvas'); c.width = size; c.height = o.full ? size * 1.6 : size; const S = SPECIES[p.look.sp], T = S.tall, top = 1.5 * T + (S.neck || 0) * 0.17;
  shoot(c.getContext('2d'), c.width, c.height, [{ look: p.look, kit, num: p.num || 0, gk: p.pos === 'GK', yaw: o.yaw ?? 0.52, mood: o.mood, t: 1.2, pose: o.pose, a: o.a, u: o.u, slot: 7 }], o.full ? { h: 2.75, y: 1.12 } : p.look.sp === 'hare' ? { h: 1.2, y: top + 0.09, x: 0.03 } : { h: 1.06, y: top, x: 0.03 }); if (kept.size > 420) kept.delete(kept.keys().next().value); kept.set(k, c); return c;
}
export function boothFigures() { return F; }
