// DEAD SHIFT — one part of a bigger map, built in its own numbers and set down where it belongs: moved, and turned by quarter turns.
// The part gets its own bench (k) and its own ground (f). Whatever it builds, blocks, lights or lets in lands in the right place, and
// it is drawn only when somebody standing where you stand could see it (see: { layer: (zone, eye) => true }).
import * as THREE from 'three';

/** zones: { its own letter: the letter on the whole map }. returns { f, k, out(x, y, z), local(p), yaw } */
export function frame(F, K, { id, x = 0, y = 0, z = 0, turn = 0, zones = null, see = {} }) {
  const a = turn * Math.PI / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)), w = (u, v) => [x + u * c + v * s, z - u * s + v * c], dir = (u, v) => [u * c + v * s, -u * s + v * c], odd = turn % 2 !== 0;
  const FACES = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }, turned = (q) => { if (!q) return q; const [u, v] = dir(...FACES[q]); return Object.keys(FACES).find((k) => FACES[k][0] === u && FACES[k][1] === v); };
  const zone = (q) => (zones ? zones[q] : q), many = (q) => [...q].map(zone).filter(Boolean).join(''), T = new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z);
  const place = (g) => { g.position.set(x, y, z); g.rotation.y = a; return g; }, S = { id, on: false };
  const out = (u, h, v) => { const [p, q] = w(u, v); return { x: p, y: y + h, z: q }; }, local = (p, to = {}) => { const u = p.x - x, v = p.z - z; to.x = u * c - v * s; to.y = p.y - y; to.z = u * s + v * c; return to; };

  // ------------------------------------------------------------ the ground
  const f = Object.create(F), two = (x0, z0, x1, z1) => { const [p, q] = w(x0, z0), [r, t] = w(x1, z1); return [Math.min(p, r), Math.min(q, t), Math.max(p, r), Math.max(q, t)]; }; let k = null;
  Object.assign(f, { windows: [], up: F,
    box: (x0, z0, x1, z1, y0, y1, o = {}) => F.box(...two(x0, z0, x1, z1), y + y0, y + y1, o),
    drum: (u, v, r, y0, y1, o = {}) => { const [p, q] = w(u, v); return F.drum(p, q, r, y + y0, y + y1, o); },
    ramp: (ax, x0, z0, x1, z1, ya, yb, o = {}) => { const [u, v] = dir(ax === 'x' ? 1 : 0, ax === 'x' ? 0 : 1), up = u + v > 0, q = o.y0 === undefined ? o : { ...o, y0: o.y0 + y }; return F.ramp(u ? 'x' : 'z', ...two(x0, z0, x1, z1), y + (up ? ya : yb), y + (up ? yb : ya), q); },
    room: (q, x0, z0, x1, z1, y0 = -50, y1 = 200) => F.room(zone(q), ...two(x0, z0, x1, z1), y + y0, y + y1),
    lamp: (u, h, v, color, base, o = {}) => { const [p, q] = w(u, v), l = F.lamp(p, y + h, q, color, base, { ...o, gy: y + (o.gy || 0), zones: o.zones ? many(o.zones) : null }); l.home = k.sheetGroup; return l; },
    obj: (type, u, v, q, o = {}) => { const [p, r] = w(u, v); return F.obj(type, p, r, turned(q), { ...o, y: y + (o.y || 0) }); },
    window: (u, v, q, o = {}) => { const [p, r] = w(u, v); F.window(p, r, turned(q), { ...o, y: y + (o.y || 0) }); const [dx, dz] = FACES[q]; f.windows.push({ x: u + dx, z: v + dz, dx, dz, zone: F.windows[F.windows.length - 1].zone }); },
    way: (type, u, v, q, o = {}) => { const [p, r] = w(u, v), e = { ...o, y: y + (o.y || 0) }; if (o.my !== undefined) e.my = y + o.my; if (o.zone) e.zone = zone(o.zone); if (o.standX !== undefined) [e.standX, e.standZ] = w(o.standX, o.standZ); return F.way(type, p, r, turned(q), e); },
    door: (n, cost, zs, u, v, boxes, slab, o = {}) => { const [p, r] = w(u, v); return F.door(n, cost, zs.map(zone), p, r, boxes.map((b) => [...two(b[0], b[1], b[2], b[3]), y + (b[4] ?? -0.5), y + (b[5] ?? 40)]), slab, { ...o, y: y + (o.y || 0), hx: odd ? o.hz || 0 : o.hx || 0, hz: odd ? o.hx || 0 : o.hz || 0 }); },
  });

  // ------------------------------------------------------------ the bench
  k = Object.create(K); k.F = f; k.xs = [{ m: T, lean: null }]; k.root = place(new THREE.Group()); K.root.add(k.root); const here = {}, eye = {};
  k.layer = (name) => { let Y = K.layers.find((q) => q.name === `${id}:${name}`); if (!Y) { const look = see[name] || see.all || (() => true); K.layer(`${id}:${name}`, (P) => look(F.lastZ || F.start, P)); Y = K.layers[K.layers.length - 1]; Y.inner = place(new THREE.Group()); Y.group.add(Y.inner); (S.layers || (S.layers = [])).push(Y); } k.g = Y.g; k.group = Y.inner; k.sheetGroup = Y.group; return k; };
  k.shaft = (corners, d, len, color, strength) => { const [u, v] = dir(d[0], d[2]); return K.shaft.call({ g: k.g }, corners.map((p) => { const q = out(...p); return [q.x, q.y, q.z]; }), [u, d[1], v], len, color, strength); };
  const seen = () => S.layers.some((Y) => Y.group.visible), cam = { getWorldDirection(v) { eye.g.camera.getWorldDirection(v); const u = v.x * c - v.z * s, t = v.x * s + v.z * c; v.x = u; v.z = t; return v; } }, near = { camera: cam };
  k.moving = { push: (fn) => K.moving.push((dt, t, on, g) => { if (seen()) fn(dt, t, on, g); }) };
  k.peek = { push: (...list) => { for (const q of list) K.peek.push({ update: (dt, t, P, g) => { const on = k.root.visible = seen(); if (!on || !P) return; eye.g = g; q.update(dt, t, local(P, here), g ? near : null); } }); } };
  k.layer('all'); return { f, k, out, local, yaw: a, w };
}
