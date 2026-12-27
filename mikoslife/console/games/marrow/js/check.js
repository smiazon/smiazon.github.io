// MARROW SPRING: a check for the eye. Is up still up, are the ledges level and true to size, at every height and while the world turns?
// Only loaded by tests: await __t.check(). It drives the real camera, nothing is drawn.
const DEG = 180 / Math.PI;
export function check(W, V, S, aspect = [1280, 720]) {
  V.press.resize(...aspect); const A = aspect[0] / aspect[1], keep = S.player, mode = S.mode; S.mode = 'play'; V.stageD = 0;
  const at = (x, h, d = 0) => { const q = V.toScreen(x / 50, h / 50, d); return { x: q.x * A, y: q.y }; };
  const P = { x: 0, y: 0, h: 0, vx: 0, vy: 0, state: 'ground', lastGroundH: 0, crumpled: false }; S.player = P;
  const set = (x, foot, h, vx, vy, air) => { P.x = x; P.h = h; P.y = -h; P.vx = vx; P.vy = vy; P.state = air ? 'air' : 'ground'; P.lastGroundH = foot; };
  const cam = (dt, snap) => { V.follow(S, dt, snap); V._aimCamera(); };
  const flat = W.polys.filter((p) => p.x1 != null && p.top != null && ['ledge', 'island', 'spire', 'mush'].includes(p.kind) && !p.dam);
  const o = { jumps: 0, lineMax: 0, lineSum: 0, bowMax: 0, pathMax: 0, pathSum: 0, plats: 0, tiltMax: 0, tiltSum: 0, wideMin: 9, wideMax: 0, tallMin: 9, tallMax: 0, bendMax: 0, turnTiltSwing: 0, turnShapeSwing: 0, worst: {} };
  const worst = (k, v, w) => { if (v > (o[k] || 0)) { o[k] = v; o.worst[k] = w; } };
  const seen = new Map(); // how one ledge looks from one frame to the next
  const look = (fresh) => { // every ledge on the screen, against what a plain flat drawing of it would be
    if (fresh) seen.clear(); const c = V.cam, u0 = at(c.x * 50, c.h * 50), u1 = at(c.x * 50 + 50, c.h * 50), unit = Math.hypot(u1.x - u0.x, u1.y - u0.y); // one metre in the middle of the picture
    for (const p of flat) {
      if (Math.abs(p.top / 50 - c.h) > 14 || Math.abs((p.x1 + p.x2) / 100 - c.x) > 13) continue; // (the ones on the far side of the tube do not count)
      const a = at(p.x1, p.top), b = at(p.x2, p.top); if (Math.max(Math.abs(a.x), Math.abs(b.x)) > A || Math.max(Math.abs(a.y), Math.abs(b.y)) > 1) continue;
      const m = at((p.x1 + p.x2) / 2, p.top), t = at((p.x1 + p.x2) / 2, p.top + 100), w = (p.x2 - p.x1) / 50, wide = Math.hypot(b.x - a.x, b.y - a.y) / w / unit, tall = Math.hypot(t.x - m.x, t.y - m.y) / 2 / unit, tilt = Math.atan2(b.y - a.y, b.x - a.x) * DEG, name = `${Math.round(p.x1)},${p.top}`;
      o.plats++; o.tiltSum += Math.abs(tilt); worst('tiltMax', Math.abs(tilt), name); if (wide < o.wideMin) { o.wideMin = wide; o.worst.wideMin = name; } if (wide > o.wideMax) { o.wideMax = wide; o.worst.wideMax = name; } o.tallMin = Math.min(o.tallMin, tall); o.tallMax = Math.max(o.tallMax, tall);
      worst('bendMax', Math.abs((m.x - a.x) * (b.y - a.y) - (m.y - a.y) * (b.x - a.x)) / Math.hypot(b.x - a.x, b.y - a.y) / unit * 100, name); // cm off its own straight edge
      const s = seen.get(p); if (!s) seen.set(p, { t0: tilt, t1: tilt, w0: wide, w1: wide }); else { s.t0 = Math.min(s.t0, tilt); s.t1 = Math.max(s.t1, tilt); s.w0 = Math.min(s.w0, wide); s.w1 = Math.max(s.w1, wide); worst('turnTiltSwing', s.t1 - s.t0, name); worst('turnShapeSwing', s.w1 / s.w0 - 1, name); }
    }
  };
  for (const p of flat) for (const u of [0.1, 0.5, 0.9]) { // a full jump straight up from three places on every ledge there is
    const x = p.x1 + (p.x2 - p.x1) * u, f = p.top; set(x, f, f + 77, 0, 0, false); cam(0, true); for (let i = 0; i < 90; i++) cam(1 / 60);
    const a = at(x, f), b = at(x, f + 480), dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy), ang = Math.abs(Math.atan2(dx, dy)) * DEG, name = `${Math.round(x)},${f}`; o.jumps++; o.lineSum += ang; worst('lineMax', ang, name);
    for (let k = 1; k < 12; k++) { const q = at(x, f + 40 * k); worst('bowMax', Math.abs((q.x - a.x) * dy - (q.y - a.y) * dx) / l / (l / 9.6) * 100, name); }
    look(true); let top = 0; const g = 1500 * (f > 15000 ? 0.42 : 1), v0 = Math.sqrt(2 * g * 480); // now with the live camera: where you are against where you left the ground
    for (let t = 1 / 60; t < v0 / g; t += 1 / 60) { const h = v0 * t - g * t * t / 2; set(x, f, f + 77 + h, 0, -(v0 - g * t), true); cam(1 / 60); look(false); if (h > 60) { const e = at(x, f), q = at(x, f + h); top = Math.max(top, Math.abs(Math.atan2(q.x - e.x, q.y - e.y)) * DEG); } } o.pathSum += top; worst('pathMax', top, name);
  }
  const R = W.route; for (let i = 0; i + 1 < R.length; i++) { // from each ledge of the climb over to the next one, so the world turns
    const a = (R[i].x1 + R[i].x2) / 2, b = (R[i + 1].x1 + R[i + 1].x2) / 2; set(a, R[i].h, R[i].h + 77, 0, 0, false); cam(0, true); for (let k = 0; k < 90; k++) cam(1 / 60); look(true);
    for (let k = 1; k <= 60; k++) { const u = k / 60; set(a + (b - a) * u, R[i].h, R[i].h + 77 + (R[i + 1].h - R[i].h) * u + 130 * Math.sin(u * Math.PI), b - a, 0, true); cam(1 / 60); look(false); }
  }
  S.player = keep; S.mode = mode; o.lineMean = o.lineSum / o.jumps; o.pathMean = o.pathSum / o.jumps; o.tiltMean = o.tiltSum / o.plats; delete o.lineSum; delete o.pathSum; delete o.tiltSum; for (const k in o) if (typeof o[k] === 'number') o[k] = +o[k].toFixed(3); return o;
}
