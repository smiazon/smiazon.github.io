// The director of the killcam. It follows you in, hangs in the air with you, rides the bullet, waits by the target, then lets you have the frame.
import { dropBot } from './snipers.js';
import { tumble } from './airwork.js';
import * as THREE from 'three';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0);
const ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const io = (t) => t * t * (3 - 2 * t);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createDirector({ camera, fx, scene, audio, settings, getWorld, avatar, targets, boss, sync, losHit }) {
  const fire = (p) => { if (p.length > 1) { const d = p[1].clone().sub(p[0]).normalize(); fx.flame(p[0].clone().addScaledVector(d, 1.25).add(new V3(0, -0.12, 0)), d); } };
  let c = null, rt = 0, fi = 0, si = 0, ki = 0, phase = 'follow', pt = 0, look = null, pos = null, bulletU = 0, path = null, run = 0, seed = 0, wantCard = null;
  const bullet = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.11, 6, 16).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f0b45a', metalness: 1, roughness: 0.18, emissive: '#7a3a10', emissiveIntensity: 0.6 }));
  const wake = new THREE.Mesh(new THREE.ConeGeometry(0.07, 1.3, 18, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 0.72), new THREE.MeshBasicMaterial({ color: new THREE.Color('#bcd4ff').multiplyScalar(1.4), transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  bullet.add(shell, wake); bullet.visible = false; scene.add(bullet);
  const pGeo = new THREE.SphereGeometry(0.09, 10, 8), props = [], pMat = ['#7bdff2', '#ef476f', '#15151c'].map((k) => new THREE.MeshStandardMaterial({ color: k, roughness: 0.3, emissive: k, emissiveIntensity: 0.5 }));

  const sample = (t) => {
    while (fi < c.frames.length - 1 && c.frames[fi + 1].t <= t) fi++;
    while (fi > 0 && c.frames[fi].t > t) fi--;
    const a = c.frames[fi], b = c.frames[Math.min(fi + 1, c.frames.length - 1)], k = b.t > a.t ? clamp((t - a.t) / (b.t - a.t), 0, 1) : 0, m = (x, y) => x + (y - x) * k;
    return { a, b, k, p: new V3(m(a.x, b.x), m(a.y, b.y), m(a.z, b.z)), yaw: a.yaw + ang(a.yaw, b.yaw) * k, pitch: m(a.pitch, b.pitch), sp: a.sp, vy: a.vy };
  };
  const reach = (from, to) => { const d = to.clone().sub(from), l = d.length(); const h = losHit(from, to); return h < l ? from.clone().addScaledVector(d.divideScalar(l), Math.max(0.35, h - 0.25)) : to; };
  // never stand inside someone: if a wall is in the way, walk round the subject until there is room, then go up
  let turn = 0;
  const clear = (from, to, min) => {
    const o = to.clone().sub(from), test = (r, up) => { const q = o.clone().applyAxisAngle(UP, r); if (up) { q.multiplyScalar(0.55); q.y += up; } const h = losHit(from, from.clone().add(q)); return { p: h < q.length() ? from.clone().addScaledVector(q.clone().normalize(), Math.max(0.2, h - 0.25)) : from.clone().add(q), h: Math.min(h, q.length()) }; };
    let best = test(turn, 0); if (best.h >= min) return best.p;
    for (const r of [0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2, -2, 2.6, -2.6, Math.PI]) { const q = test(r, 0); if (q.h >= min) { turn = r; return q.p; } if (q.h > best.h) best = q; }
    for (const r of [0, 1.2, -1.2, 2.4, -2.4]) { const q = test(r, 1.9); if (q.h >= min * 0.8) return q.p; if (q.h > best.h) best = q; }
    return best.p;
  };
  const go = (p, l, k, dt) => { if (!pos) { pos = p.clone(); look = l.clone(); } else { const e = 1 - Math.exp(-k * dt); pos.lerp(p, e); look.lerp(l, e); } if (pos.y < 0.18) pos.y = 0.18; camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(look); };
  const enter = (n) => { phase = n; pt = 0; pos = null; turn = 0; };

  // ---- the short one, each time somebody gets you: their eyes, real speed, two seconds, gone
  let eyeP = null, eyeY = 0, eyeX = 0, zoom = 0, fired = false;
  function quick(dt) {
    D.t += dt; const end = Math.min(c.frames[c.frames.length - 1].t, c.killT + 0.34); rt = Math.min(end, rt + dt); const S = sample(rt), f = S.a, W = getWorld();
    while (ki < c.kills.length && c.kills[ki].t <= rt + 1e-4) { const k = c.kills[ki++], kpos = k.pos.isVector3 ? k.pos : new V3(...k.pos), dd = k.dir.isVector3 ? k.dir : new V3(...k.dir), tw = targets()[k.i]; if (tw) { dropBot(tw, dd, kpos.y - tw.mesh.position.y > 1.45); tw.down.x = tw.mesh.position.x; tw.down.y = tw.mesh.position.y; tw.down.z = tw.mesh.position.z; if (tw.mesh.userData.wreck) audio.play('bones', { far: 2 }); fx.ink(kpos, dd, new THREE.Color(tw.col), W.boxes, 1); } }
    targets().forEach((w, i) => { const o = i * 6, wt = f.wt, w2 = S.b.wt; if (!wt || o >= wt.length) return; const gone = c.kills.some((k) => k.i === i && k.t <= rt), alive = wt[o + 4] > 0.5 && !gone; w.open = wt[o + 5]; const m = (k) => wt[o + k] + (w2[o + 4] > 0.5 ? (w2[o + k] - wt[o + k]) * S.k : 0); sync(w, new V3(m(0), m(1), m(2)), wt[o + 3], alive, dt); });
    while (si < c.shots.length && c.shots[si].t <= rt) { const s = c.shots[si++], mine = (s.bot ?? -1) === c.by, p = s.path.map((q) => (q.isVector3 ? q : new V3(...q))); for (let i = 1; i < p.length; i++) fx.tracer(p[i - 1].clone(), p[i], new THREE.Color(mine ? '#ffe2b0' : '#bcd0ff'), 0.4); fire(p); if (mine) { audio.play('sniper'); zoom = Math.min(zoom, 0.55); fired = true; } }
    // the hand that aims is a bot's, so the picture is smoothed a little
    const e = eyeP ? 1 - Math.exp(-22 * dt) : 1; if (!eyeP) { eyeP = S.p.clone(); eyeY = S.yaw; eyeX = S.pitch; } eyeP.lerp(S.p, e); eyeY += ang(eyeY, S.yaw) * e; eyeX += (S.pitch - eyeX) * e;
    const you2 = targets()[c.by], far = you2 ? Math.hypot(you2.mesh.position.x - S.p.x, you2.mesh.position.z - S.p.z) : 20, want = far > 9 && rt > c.shotT - 0.75 && rt < c.killT + 0.2 ? 1 : 0; zoom += (want - zoom) * (1 - Math.exp(-(want ? 11 : 16) * dt));
    camera.up.set(0, 1, 0); camera.rotation.order = 'YXZ'; camera.position.set(eyeP.x, eyeP.y + (f.cr > 0.3 ? 1.22 : 1.6), eyeP.z); camera.rotation.set(eyeX, eyeY, 0); camera.fov = settings.fov + (clamp(9 + far * 0.1, 10, 24) + 6 - settings.fov) * io(clamp(zoom, 0, 1)); camera.updateProjectionMatrix();
    D.fxDt = dt; D.zoom = zoom; if (rt >= end) { pt += dt; if (pt > 0.12) D.done = true; } return { w: 0, sc: zoom > 0.86 ? 1 : 0, b: 0, k: zoom, fired };
  }
  const D = {
    done: false, t: 0, fxDt: 0,
    start(clip, { onCard }) {
      c = clip; fi = si = ki = 0; rt = c.frames[0].t; D.done = false; D.t = 0; pt = 0; run = 0; wantCard = onCard; seed = Math.random() > 0.5 ? 1 : -1; path = null;
      while (si < c.shots.length && c.shots[si].t < rt) si++;
      const s = c.shots.filter((x) => x.t <= c.shotT + 1e-3 && (x.bot ?? -1) === (c.by ?? -1)).pop();
      if (!c.thrown && s && s.path.length > 1) {
        path = s.path.map((p) => (p.isVector3 ? p : new V3(...p))); path = [path[0].clone().add(new V3(0, -0.08, 0)), ...path.slice(1)];
        path.len = [0]; for (let i = 1; i < path.length; i++) path.len.push(path.len[i - 1] + path[i].distanceTo(path[i - 1]));
        // stop at the target, not in the wall behind it
        const k = c.kills.find((x) => Math.abs(x.t - c.killT) < 0.02); if (k) { let bi = path.length - 1, bd = 1e9, bs = path.len[bi]; const kp = k.pos.isVector3 ? k.pos : new V3(...k.pos); for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i], ab = b.clone().sub(a), t = clamp(kp.clone().sub(a).dot(ab) / Math.max(1e-6, ab.lengthSq()), 0, 1), d = a.clone().addScaledVector(ab, t).distanceTo(kp); if (d < bd - 0.01) { bd = d; bi = i; bs = path.len[i - 1] + ab.length() * t; } } path.end = Math.max(1, bs - 0.7); void bi; } else path.end = path.len[path.length - 1];
      }
      if (c.quick) { eyeP = null; zoom = 0; fired = false; return; }
      enter('follow'); const av = avatar(); av.visible = true;
    },
    stop() { bullet.visible = false; props.forEach((m) => (m.visible = false)); const av = avatar(); if (av) av.visible = false; camera.up.set(0, 1, 0); c = null; },
    update(dt) {
      if (!c) return null; if (c.quick) return quick(dt);
      D.t += dt; pt += dt; let speed = 1;
      const end = c.frames[c.frames.length - 1].t, hang = c.shotT - 0.62, av = avatar();
      const kill = c.kills.find((x) => Math.abs(x.t - c.killT) < 0.02) || c.kills[c.kills.length - 1], kp = kill ? (kill.pos.isVector3 ? kill.pos : new V3(...kill.pos)) : null, kd = kill ? (kill.dir.isVector3 ? kill.dir : new V3(...kill.dir)) : new V3(0, 0, -1);

      if (phase === 'follow') { speed = rt < hang - 0.7 ? 1.12 : 0.85; if (rt >= hang) enter('hang'); }
      else if (phase === 'hang') { speed = 0.34; if (rt >= c.shotT - 0.012) { if (path) { enter('bullet'); bulletU = 0; audio.play('sniper'); audio.play('whoosh'); fx.ring(path[0].clone(), path[1].clone().sub(path[0]).normalize(), new THREE.Color('#ffe2b0'), 0.9, 0.5); } else enter('wait'); } }
      else if (phase === 'bullet') speed = 0;
      else if (phase === 'wait') { speed = 0.5; if (rt >= c.killT) enter('impact'); }
      else if (phase === 'impact') { speed = pt < 0.9 ? 0.16 : 0.5; if (rt >= end || pt > 2.1) enter('card'); }
      else if (phase === 'card') { speed = 0; if (wantCard) { wantCard(); wantCard = null; } if (pt > 2.7) { D.done = true; } }

      if (phase === 'bullet') {
        const L = path.end, dur = clamp(0.55 + L / 62, 0.75, 2.3); bulletU = Math.min(1, bulletU + dt / dur); const u = bulletU, s = L * (u < 0.2 ? u * 0.55 : 0.11 + (u - 0.2) * 1.1125);
        let i = 1; while (i < path.length - 1 && path.len[i] < s) i++;
        const a = path[i - 1], b = path[i], d = b.clone().sub(a).normalize(), p = a.clone().addScaledVector(d, s - path.len[i - 1]);
        bullet.visible = true; bullet.position.copy(p); bullet.lookAt(p.clone().sub(d)); bullet.rotateZ(D.t * 30); wake.scale.setScalar(0.8 + 0.3 * u);
        rt = Math.max(rt, Math.min(c.killT - 0.002, c.shotT + (c.killT - c.shotT) * u));
        const side = new V3().crossVectors(d, UP).normalize().multiplyScalar(seed * (0.34 + 0.3 * Math.sin(u * 3)));
        const want = reach(p, p.clone().addScaledVector(d, -1.15 - 0.6 * u).add(side).add(new V3(0, 0.16, 0)));
        go(want, p.clone().addScaledVector(d, 5), 16, dt); camera.fov = 64 + 14 * u;
        if (u >= 1) { bullet.visible = false; enter('impact'); rt = c.killT - 0.001; }
      } else rt = Math.min(end, rt + dt * speed);

      const S = sample(rt), f = S.a;
      while (ki < c.kills.length && c.kills[ki].t <= rt + 1e-4) { const k = c.kills[ki++], W = getWorld(), kpos = k.pos.isVector3 ? k.pos : new V3(...k.pos), dd = k.dir.isVector3 ? k.dir : new V3(...k.dir), tw = targets()[k.i]; if (k.kind === 'bot' && tw) { dropBot(tw, dd, kpos.y - tw.mesh.position.y > 1.45); tw.down.x = tw.mesh.position.x; tw.down.y = tw.mesh.position.y; tw.down.z = tw.mesh.position.z; if (tw.mesh.userData.wreck) audio.play('bones', { far: 2 }); fx.ink(kpos, dd, new THREE.Color(tw.col), W.boxes, 1.4); } else fx.burst(kpos, dd, tw ? new THREE.Color(tw.col) : W.pal[1], W.pal[2], W.boxes, k.kind === 'director' ? 3.4 : k.kind === 'far' ? 2.4 : 1.15); audio.play('kill', { streak: ki }); if (Math.abs(k.t - c.killT) < 0.02) audio.play('boom'); }
      // targets
      targets().forEach((w, i) => { const o = i * 6, wt = f.wt, w2 = S.b.wt; if (!wt || o >= wt.length) return; const alive = wt[o + 4] > 0.5 && !(kill && i === c.ki && rt >= c.killT); w.open = wt[o + 5]; w.pop = 1; w.t += dt * (speed || 0.05); const m = (k) => wt[o + k] + (w2[o + 4] > 0.5 ? (w2[o + k] - wt[o + k]) * S.k : 0); sync(w, new V3(m(0), m(1), m(2)), wt[o + 3], alive, dt * (speed || 0.05)); });
      const B = boss(); if (B && f.boss) B.pose(f.boss, dt);
      f.pr.forEach((q, i) => { if (!props[i]) { props[i] = new THREE.Mesh(pGeo, pMat[0]); scene.add(props[i]); } props[i].visible = true; props[i].material = pMat[q[3]]; props[i].scale.set(q[3] === 2 ? 3 : 1, q[3] === 2 ? 0.25 : 1, q[3] === 2 ? 3 : 1); props[i].position.set(q[0], q[1], q[2]); });
      for (let i = f.pr.length; i < props.length; i++) props[i].visible = false;
      while (si < c.shots.length && c.shots[si].t <= rt) { const s = c.shots[si++]; if (Math.abs(s.t - c.shotT) < 0.01 && path && (s.bot ?? -1) === (c.by ?? -1)) continue; const p = s.path.map((q) => (q.isVector3 ? q : new V3(...q))); for (let i = 1; i < p.length; i++) fx.tracer(p[i - 1].clone().add(new V3(0, i === 1 ? -0.12 : 0, 0)), p[i], new THREE.Color('#bcd0ff'), 0.5); fire(p); audio.play('sniper'); }
      D.fxDt = dt * (phase === 'card' ? 0.3 : phase === 'impact' ? (pt < 0.9 ? 0.2 : 0.6) : speed || 0.12);

      // you
      run += S.sp * dt * speed * 1.45; const gun = c.guns[f.w] || c.guns[0]; if (av.userData.gunId !== gun) av.userData.setGun(gun, c.wrap);
      av.position.copy(S.p); av.rotation.set(0, S.yaw, 0); tumble(av, f.bf, S.b && S.b.bf, S.k); av.userData.pose({ speed: S.sp, phase: run, air: !!f.air, vy: S.vy, slide: !!f.sl, board: !!f.b, hang: !!f.h, wall: f.wr, pitch: S.pitch, flip: f.fl }, Math.max(0.004, dt * (speed || 0.02)));
      av.visible = true;

      const chest = S.p.clone().add(new V3(0, 1.15, 0)), aim = kp ? kp.clone().sub(chest) : new V3(-Math.sin(S.yaw), 0, -Math.cos(S.yaw)); aim.normalize();
      const side = new V3().crossVectors(aim, UP).normalize();
      if (phase === 'follow') {
        // low and close, sliding from behind to beside
        const a = S.p.clone().addScaledVector(aim, -3.3 + pt * 0.35).addScaledVector(side, seed * (1.5 + pt * 0.35)); a.y = S.p.y + 0.55;
        go(clear(chest, a, 1.7), chest.clone().addScaledVector(aim, 1.2), 7, dt); camera.fov = 66;
      } else if (phase === 'hang') {
        // in front of you as you turn, then round to your shoulder in time for the shot
        const u = io(clamp((rt - (c.shotT - 0.62)) / 0.6, 0, 1)), th = 2.5 - u * 2.15;
        const off = aim.clone().multiplyScalar(-Math.cos(th) * (2.5 - u * 0.5)).addScaledVector(side, seed * (Math.sin(th) * 2.2 + 0.35)); off.y = 0.1 + u * 0.55;
        go(clear(chest, chest.clone().add(off), 1.25), chest.clone().addScaledVector(aim, u * 5).add(new V3(0, 0.1, 0)), pt < 0.05 ? 60 : 10, dt); camera.fov = 54 - u * 8;
      } else if (phase === 'wait' && kp) {
        const a = kp.clone().addScaledVector(aim, 1.2).addScaledVector(side, seed * 2.1).add(new V3(0, 0.7, 0)); go(clear(kp, a, 1.4), kp.clone().lerp(chest, 0.18), 8, dt); camera.fov = 52;
      } else if (phase === 'impact' && kp) {
        const big = kill && (kill.kind === 'far' ? 2.6 : kill.kind === 'director' ? 3.4 : 1), k2 = kd.clone().setY(kd.y * 0.4).normalize(), s2 = new V3().crossVectors(k2, UP).normalize();
        const a = kp.clone().addScaledVector(k2, (-2.6 - pt * 0.4) * big).addScaledVector(s2, seed * (1.9 + pt * 0.5) * big).add(new V3(0, 0.55 * big, 0)); go(clear(kp, a, 1.6), kp.clone().add(new V3(0, 0.05, 0)), 9, dt); camera.fov = 58;
        if (settings.motion) { const q = Math.max(0, 0.35 - pt) * 0.09; camera.position.x += (Math.random() - 0.5) * q; camera.position.y += (Math.random() - 0.5) * q; }
      } else if (phase === 'card') {
        const a = S.yaw + Math.PI + seed * (0.62 + pt * 0.12), q = S.p.clone().add(new V3(Math.sin(a) * 2.5, 0.95, Math.cos(a) * 2.5)); go(clear(chest, q, 1.8), chest.clone().add(new V3(0, 0.12, 0)), 8, dt); camera.fov = 48;
      }
      camera.updateProjectionMatrix();
      return null;
    },
  };
  return D;
}
