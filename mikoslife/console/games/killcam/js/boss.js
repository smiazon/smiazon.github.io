// The Director: a camera the size of a van. It has filmed everything you have done, and it wants the last shot to be its own.
// One: four small eyes, two open at a time. Two: the great lens, open only while it is looking at you. Three: it wants a trick it has not seen.
import * as THREE from 'three';
import { buildTarget } from './models.js';
import { flipName } from './airwork.js';

const V3 = THREE.Vector3, D2R = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export function createBoss(o) {
  const col = new THREE.Color('#ff4a5e'), mesh = buildTarget('director', col), U = mesh.userData; o.scene.add(mesh);
  const pos = new V3(0, 11, -15); let yaw = Math.PI, pitch = 0, t = 0, phase = 1, sus = 0, cool = 3, lid = 0, hurt = 0, shy = 0, dead = false, p3 = 0, spin = 1, chat = 0, seenT = 0;
  const pods = U.pods.map((p, i) => ({ i, p, alive: true, open: 0 })); let heart = 3;
  const spot = o.replay ? null : new THREE.SpotLight('#fff0cc', 26, 60, 0.34, 0.55, 0.6); if (spot) { o.scene.add(spot, spot.target); }
  const world = (v) => v.applyMatrix4(mesh.matrixWorld);
  const place = () => { mesh.position.copy(pos); mesh.rotation.set(pitch, yaw, Math.sin(t * 0.7) * 0.05 + hurt * Math.sin(t * 40) * 0.06, 'YXZ'); mesh.updateMatrixWorld(true); };
  const lens = { boss: true, kind: 'director', r: 1.5, pos: new V3(), alive: true, blocks: (d) => lid < 0.4 || d.dot(new V3(0, 0, -1).applyEuler(mesh.rotation)) > -0.15, clank: () => { hurt = Math.max(hurt, 0.2); } };
  const pb = pods.map((q) => ({ boss: true, kind: 'pod', r: 0.72, pos: new V3(), pod: q, blocks: () => q.open < 0.4 }));
  const body = { boss: true, kind: 'body', r: 2, pos: new V3(), blocks: () => true };
  const name = () => (phase === 1 ? 'Shoot the eyes while they are open' : phase === 2 ? 'It opens when it sees you' : p3 > 40 ? 'Any shot from the air will do now' : 'It has seen everything. Spin');
  const show = () => { if (!o.bar) return; const left = phase === 1 ? pods.filter((q) => q.alive).length : phase === 2 ? heart : 1, all = phase === 1 ? 4 : phase === 2 ? 3 : 1; o.bar.classList.add('on'); o.bar.innerHTML = `<b>The Director</b><div class="pips">${Array.from({ length: all }, (_, i) => `<i class="${i < left ? 'on' : ''}"></i>`).join('')}</div><span>${name()}</span>`; };
  const pose = (dt) => {
    pods.forEach((q) => { q.p.visible = q.alive; q.p.userData.lid.rotation.x = Math.PI / 2 * 0 + (-Math.PI / 2 + q.open * 1.9); q.p.userData.irisM.color.set('#ff5a6a').multiplyScalar(0.6 + q.open * 2); });
    U.lids.forEach((l, i) => { l.rotation.x = (i ? -1 : 1) * (lid * 1.3); });
    for (const s of U.spin) s.rotation.x += dt * spin;
    U.iris.scale.setScalar(1 - sus * 0.3); U.irisM.color.set('#ff5a6a').lerp(new THREE.Color('#fff'), sus * 0.4).multiplyScalar(1.4 + sus * 2);
    U.coneMat.uniforms.a.value = dead ? 0 : 0.14 + sus * 0.34; U.coneMat.uniforms.t.value = t;
  };
  place(); show();
  return {
    mesh, get phase() { return phase; }, get heart() { return heart; }, get pods() { return pods; }, get lid() { return lid; }, lens, pos,
    hitboxes() {
      if (dead) return []; const l = [];
      pb.forEach((b) => { if (b.pod.alive && phase === 1) { b.pos.setFromMatrixPosition(b.pod.p.matrixWorld); l.push(b); } });
      lens.pos.copy(world(new V3(0, 0, -2.9))); l.push(lens); body.pos.copy(world(new V3(0, 0, 0.4))); l.push(body); return l;
    },
    hit(w, shot, dist, dir) {
      if (dead) return; const at = w.pos.clone();
      if (w.pod) {
        shy = 1.5; t += 2.4; // it shuts the rest, and moves
        w.pod.alive = false; o.fx.burst(at, dir, col, o.world.pal[2], o.world.boxes, 1.3); o.audio.play('kill', { streak: 5 - pods.filter((q) => q.alive).length }); o.score(400); o.popup('An eye', 400, true); hurt = 1; o.punch(1);
        if (!pods.some((q) => q.alive)) { phase = 2; cool = 1.6; o.calm(); o.callout('Look at me'); o.audio.play('roar'); }
        show(); return;
      }
      if (w.kind !== 'director') return;
      if (phase === 2) {
        heart--; hurt = 1; lid = 0; sus = 0; cool = 1.8; o.fx.burst(at, dir, col, o.world.pal[2], o.world.boxes, 1.6); o.audio.play('kill', { streak: 5 - heart }); o.audio.play('roar'); o.score(800); o.popup('Right in the lens', 800, true); o.punch(1.6);
        if (heart <= 0) { phase = 3; p3 = 0; o.calm(); o.callout('Show me something new'); }
        show(); return;
      }
      if (phase === 3) {
        const sp = shot.air ? shot.spin : 0;
        if (sp < 165 && !shot.flips && !(p3 > 40 && shot.air)) { o.audio.play('clank'); o.fx.sparks(at, dir.clone().negate(), new THREE.Color('#ffd27a').multiplyScalar(3), 20); o.popup('Seen it'); chat++; hurt = 0.4; show(); return; }
        dead = true; mesh.visible = false; if (spot) spot.intensity = 0; o.fx.burst(at, dir, col, o.world.pal[2], o.world.boxes, 3.4); o.audio.play('boom'); o.audio.play('kill', { streak: 5 }); o.score(5000); o.popup('Cut', 5000, true); o.punch(2); o.slowmo(0.7); o.bar.classList.remove('on');
        o.kills.push({ t: o.now(), i: -1, pos: at.clone(), dir: dir.clone().normalize(), kind: 'director' });
        o.finish({ killT: o.now(), shotT: shot.t, at: o.now() + 1.2, title: 'Final cut', sub: `${shot.flips ? `${flipName(shot.flips)} · ` : ''}${sp >= 165 ? `${Math.round(sp / 90) * 90}° · ` : ''}The Director · ${Math.round(dist)} m`, score: 9999, worth: true, ki: -1, thrown: !['mural', 'paperplane', 'echo'].includes(shot.weapon), boss: true });
      }
    },
    update(dt, eye) {
      if (dead) return 0;
      t += dt; hurt = Math.max(0, hurt - dt * 1.6); if (phase === 3) { const was = p3; p3 += dt; if (was <= 40 && p3 > 40) show(); }
      // it circles the yard, lower and quicker as it loses eyes
      const a = t * (phase === 1 ? 0.13 : 0.18) + 2.2, r = phase === 3 ? 13 : 17; pos.x = damp(pos.x, Math.cos(a) * r, 0.9, dt); pos.z = damp(pos.z, Math.sin(a) * r, 0.9, dt); pos.y = damp(pos.y, (phase === 1 ? 11 : phase === 2 ? 9.6 : 8.6) + Math.sin(t * 0.8) * 0.8, 1, dt);
      const v = eye.clone().sub(pos), d = v.length(), wantYaw = Math.atan2(-v.x, -v.z) + (phase === 1 ? Math.sin(t * 0.5) * 0.5 : phase === 2 ? Math.sin(t * 0.45) * 0.42 : 0), wantPitch = Math.atan2(v.y, Math.hypot(v.x, v.z));
      yaw += clamp(ang(yaw, wantYaw), -1, 1) * (1 - Math.exp(-(phase === 1 ? 0.9 : 1.5) * dt)) * (hurt > 0.3 ? 0 : 1); pitch = damp(pitch, wantPitch, 2, dt);
      place();
      const f = new V3(0, 0, -1).applyEuler(mesh.rotation), an = f.angleTo(v.clone().divideScalar(d)) / D2R; let seen = false; cool -= dt;
      if (cool <= 0 && an < 21 && o.losClear(pos.clone().addScaledVector(f, 3.4), eye)) seen = true;
      if (seen) { if (sus === 0) o.audio.play('watch'); sus += dt * (phase === 1 ? 0.3 : phase === 2 ? 0.42 : 0.24) * (o.player.ground ? 1 : 0.55); seenT += dt; if (sus >= 1) { sus = 0; cool = 3.2; lid = 0; o.expose({ sus: 0, cool: 0 }); } } else sus = Math.max(0, sus - dt * 0.4);
      lid = damp(lid, phase === 1 ? 0 : phase === 2 ? (sus > 0.08 ? 1 : 0) : 1, phase === 2 ? 5 : 3, dt); spin = 1 + sus * 7 + (phase - 1);
      const k = Math.floor(t / 3.4) % 2; const live = pods.filter((q) => q.alive); shy = Math.max(0, shy - dt); live.forEach((q, i) => { q.open = damp(q.open, shy > 0 ? 0 : live.length <= 2 ? (Math.floor(t / 2.2) % 3 ? 1 : 0) : i % 2 === k ? 1 : 0, 7, dt); });
      pose(dt);
      if (spot) { spot.position.copy(pos).addScaledVector(f, 3); spot.target.position.copy(pos).addScaledVector(f, 30); spot.target.updateMatrixWorld(); spot.intensity = 20 + sus * 34; }
      return sus;
    },
    snap() { return [pos.x, pos.y, pos.z, yaw, pitch, lid, sus, dead ? 0 : 1, ...pods.map((q) => (q.alive ? q.open : -1))]; },
    pose(s, dt) { t += dt * 0.3; pos.set(s[0], s[1], s[2]); yaw = s[3]; pitch = s[4]; lid = s[5]; sus = s[6]; mesh.visible = s[7] > 0.5; pods.forEach((q, i) => { q.alive = s[8 + i] >= 0; q.open = Math.max(0, s[8 + i]); }); place(); pose(dt * 0.3); if (spot) spot.intensity = mesh.visible ? 26 : 0; },
    dispose() { o.scene.remove(mesh); if (spot) { o.scene.remove(spot, spot.target); spot.dispose(); } if (o.bar) o.bar.classList.remove('on'); mesh.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); void chat; void seenT; },
  };
}
