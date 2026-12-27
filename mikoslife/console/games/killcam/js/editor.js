// The park editor. A one metre grid, a piece in your hand, and one key to drop in and skate what you just built.
import * as THREE from 'three';
import { PIECES, pieceOf, THEMES, parks } from './parks.js';
import { makeRamp, onRamp, surf } from './solid.js';
import { pad } from './pad.js';
import { keys as caps } from './tutorial.js';

const V3 = THREE.Vector3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), LIM = 30, MAX = 90;
const SIZES = [1, 1.35, 0.7], esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// a small plan of each piece, drawn in one line
const ICON = { quarter: 'M3 21h18V5h-4q-2 13-14 14z', bank: 'M3 21h18V8z', kicker: 'M5 21h14V12z', funbox: 'M2 21h20l-6-9H8z', spine: 'M2 21h20Q13 18 12 6q-1 12-10 15z', stairs: 'M3 21v-4h4v-4h5V9h5V5h4v16z', ledge: 'M3 21v-7h18v7z', rail: 'M3 10h18v2H3zM6 12h2v9H6zM16 12h2v9h-2z', gap: 'M2 21h7v-8zM22 21h-7v-8z', box: 'M4 21V8h16v13z', light: 'M11 9h2v12h-2zM7 3h10l-2 6H9z', cone: 'M11 5h2l4 14H7zM5 19h14v2H5z', start: 'M12 3l6 9h-4v9h-4v-9H6z' };
const TOOLS = [...PIECES.map((p) => ({ id: p.id, name: p.name })), { id: 'start', name: 'Start' }];

export function createEditor({ onSkate, onLeave, onChange, toast }) {
  let c = null, park = null, tool = 'quarter', rot = 1, raise = 0, size = 0, undo = [], redo = [], live = false, ghost = null, ghostKey = '', held = null, dirty = false;
  const cur = { x: 0, z: 0, on: true }, cam = { x: 0, z: 4, yaw: 0, dist: 34, tilt: 0.92, sx: 0, sz: 4, sy: 0, sd: 34 }, mouse = { x: 0, y: 0, in: false }, keys = {}, el = document.querySelector('#edit-hud'), $ = (s) => el.querySelector(s);
  const okM = new THREE.MeshBasicMaterial({ color: '#fff2c8', transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }), wire = new THREE.LineBasicMaterial({ color: '#ffffff' }), badM = new THREE.MeshBasicMaterial({ color: '#ff5a4a', transparent: true, opacity: 0.5, depthWrite: false });
  const root = new THREE.Group(), grid = new THREE.GridHelper(64, 64, '#ffffff', '#ffffff'); grid.material.transparent = true; grid.material.opacity = 0.13; grid.material.depthWrite = false; grid.position.y = 0.03; const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23e' })), mark = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), badM); mark.visible = false; root.add(grid, arrow, mark);

  const foot = (id, r) => { const p = pieceOf(id); if (!p) return [1, 1]; return r % 2 ? [p.w, p.d] : [p.d, p.w]; };
  // whatever is under the pointer, smallest piece first
  function pick() { let best = null, ba = 1e9; for (const it of park.items) { const [w, d] = foot(it.p, it.r || 0); if (Math.abs(cur.x - it.x) <= Math.max(0.6, w / 2) && Math.abs(cur.z - it.z) <= Math.max(0.6, d / 2) && w * d < ba) { ba = w * d; best = it; } } return best; }
  function sketch(id, r, s, y) { // the piece in your hand
    const g = new THREE.Group(); if (id === 'start') { const m = new THREE.Mesh(arrow.geometry, okM); m.rotation.y = r; m.position.y = 0.9; g.add(m); return g; }
    const m = pieceOf(id).make({ x: 0, z: 0, y, dir: r, s }), add = (geo) => { g.add(new THREE.Mesh(geo, okM), new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), wire)); };
    for (const b of m.solids || []) add(new THREE.BoxGeometry(b[2], b[4], b[3]).translate(b[0], b[5] + b[4] / 2, b[1]));
    for (const a of m.ramps || []) { const q = makeRamp(a), nx = 12, P = [], I = []; for (let i = 0; i <= nx; i++) for (let k = 0; k <= nx; k++) { const x = q.min.x + (q.max.x - q.min.x) * clamp(i / nx, 0.001, 0.999), z = q.min.z + (q.max.z - q.min.z) * clamp(k / nx, 0.001, 0.999); onRamp(q, x, z); P.push(x, surf.y + 0.02, z); if (i < nx && k < nx) { const n = i * (nx + 1) + k; I.push(n, n + 1, n + nx + 1, n + 1, n + nx + 2, n + nx + 1); } } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); add(geo); }
    for (const a of m.rails || []) { const A = new V3(a[0], a[1], a[2]), B = new V3(a[3], a[4], a[5]), l = A.distanceTo(B), t = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, l, 6), okM); t.position.copy(A).lerp(B, 0.5); t.quaternion.setFromUnitVectors(new V3(0, 1, 0), B.sub(A).normalize()); g.add(t); }
    if (m.lights) add(new THREE.CylinderGeometry(0.09, 0.09, 6, 6).translate(0, y + 3, 0)); if (m.cones) add(new THREE.ConeGeometry(0.22, 0.6, 8).translate(0, y + 0.3, 0)); return g;
  }
  const setGhost = () => { const k = [tool, rot, size, raise].join(); if (k === ghostKey) return; ghostKey = k; if (ghost) { root.remove(ghost); ghost.traverse((o) => { if (o.geometry && o.geometry !== arrow.geometry) o.geometry.dispose(); }); } ghost = sketch(tool, tool === 'start' ? -rot * Math.PI / 2 : rot, SIZES[size], raise * 0.4); root.add(ghost); };

  // ---- changes
  const snap = () => JSON.stringify([park.items, park.start, park.theme]);
  function change(fn) { undo.push(snap()); if (undo.length > 60) undo.shift(); redo = []; fn(); after(); }
  function after() { dirty = true; parks.save(park); onChange(park); bar(); }
  function step(from, to) { if (!from.length) return; to.push(snap()); [park.items, park.start, park.theme] = JSON.parse(from.pop()); c.audio.play('lift'); after(); }
  function place() {
    if (!cur.on) return; if (tool === 'start') { change(() => { park.start = [cur.x, cur.z, -rot * Math.PI / 2]; }); c.audio.play('place'); return; }
    if (park.items.length >= MAX) { toast('The park is full', `${MAX} pieces is the most it holds`); return; }
    const it = { p: tool, x: cur.x, z: cur.z, r: rot, y: +(raise * 0.4).toFixed(2), s: SIZES[size] }; if (park.items.some((q) => q.p === it.p && q.x === it.x && q.z === it.z && (q.r || 0) === it.r && Math.abs((q.y || 0) - it.y) < 0.1)) return;
    change(() => park.items.push(it)); c.audio.play('place'); if (held) { held = null; }
  }
  function remove() { const it = pick(); if (!it) return; change(() => { park.items = park.items.filter((q) => q !== it); }); c.audio.play('bump'); c.fx.puff(new V3(it.x, 0.5, it.z), new THREE.Color('#e8e0ea'), 10); }
  function take() { const it = pick(); if (!it) return; tool = it.p; rot = it.r || 0; raise = Math.round((it.y || 0) / 0.4); size = Math.max(0, SIZES.indexOf(it.s || 1)); held = it; change(() => { park.items = park.items.filter((q) => q !== it); }); c.audio.play('lift'); palette(); }
  const act = {
    turn: () => { rot = (rot + 1) % 4; c.audio.play('tick'); }, up: () => { raise = Math.min(9, raise + 1); c.audio.play('lift'); bar(); }, down: () => { raise = Math.max(0, raise - 1); c.audio.play('bump'); bar(); }, size: () => { size = (size + 1) % 3; c.audio.play('tick'); bar(); }, del: remove, take, undo: () => step(undo, redo), redo: () => step(redo, undo), skate: () => onSkate(park),
    theme: () => { const i = THEMES.findIndex((t) => t[0] === park.theme); change(() => { park.theme = THEMES[(i + 1) % THEMES.length][0]; }); }, leave: () => onLeave(park), clear: () => { change(() => { park.items = []; }); toast('Cleared', 'Z brings it back'); },
  };
  function choose(id) { tool = id; c.audio.play('click'); palette(); }

  // ---- the panels
  function palette() { $('#e-tools').innerHTML = TOOLS.map((t, i) => `<button class="${t.id === tool ? 'on' : ''}" data-tool="${t.id}" title="${t.name}"><svg viewBox="0 0 24 24"><path d="${ICON[t.id]}"/></svg><span>${t.name}</span><kbd>${'1234567890-=S'[i] === 'S' ? 'P' : '1234567890-='[i]}</kbd></button>`).join(''); }
  function bar() { $('#e-count').textContent = `${park.items.length} of ${MAX}`; $('#e-theme').textContent = (THEMES.find((t) => t[0] === park.theme) || THEMES[0])[1]; $('#e-raise').textContent = `${(raise * 0.4).toFixed(1)} m`; $('#e-size').textContent = ['Normal', 'Big', 'Small'][size]; $('[data-e="undo"]').disabled = !undo.length; }
  function hints() { $('#e-hints').innerHTML = (pad.active ? [['[Left stick]', 'Move'], ['[A]', 'Place'], ['[X]', 'Turn'], ['[B]', 'Delete'], ['[Y]', 'Pick up'], ['[Up] [Down]', 'Raise'], ['[LB] [RB]', 'Piece'], ['[Back]', 'Undo'], ['[Menu]', 'Skate it']] : [['[Click]', 'Place'], ['[R]', 'Turn'], ['[X]', 'Delete'], ['[G]', 'Pick up'], ['[Up] [Down]', 'Raise'], ['[T]', 'Size'], ['[Z]', 'Undo'], ['[W] [A] [S] [D]', 'Move'], ['[Q] [E]', 'Look round']]).map(([k, t]) => `<span>${caps(k)} ${t}</span>`).join(''); }
  el.addEventListener('click', (e) => { const t = e.target.closest('[data-tool]'), a = e.target.closest('[data-e]'); if (t) { choose(t.dataset.tool); t.blur(); } if (a) { c.audio.play('click'); act[a.dataset.e](); a.blur(); } });
  $('#e-name').addEventListener('input', (e) => { park.name = e.target.value.trim().slice(0, 20) || 'Park'; parks.save(park); }); $('#e-name').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); e.target.blur(); } });
  const typing = (e) => e.target.matches && e.target.matches('input');
  window.addEventListener('keydown', (e) => {
    if (!live || typing(e)) return; const k = e.code; if (e.metaKey || e.ctrlKey) { if (k === 'KeyZ') { e.preventDefault(); act[e.shiftKey ? 'redo' : 'undo'](); } return; }
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Escape', 'Enter'].includes(k)) { e.preventDefault(); e.stopImmediatePropagation(); } keys[k] = true;
    if (k === 'ArrowUp') act.up(); if (k === 'ArrowDown') act.down(); if (e.repeat) return; if (k === 'KeyZ') act.undo(); if (k === 'KeyY') act.redo(); if (k === 'KeyR') act.turn(); if (k === 'KeyX' || k === 'Backspace' || k === 'Delete') act.del(); if (k === 'KeyG') act.take(); if (k === 'KeyT') act.size(); if (k === 'Space') place(); if (k === 'Tab' || k === 'Enter') act.skate(); if (k === 'Escape') act.leave(); if (k === 'KeyP') choose('start');
    const n = { Digit0: 9, Minus: 10, Equal: 11 }[k] ?? (/^Digit\d$/.test(k) ? +k[5] - 1 : -1); if (n >= 0) choose(TOOLS[n].id);
  }, true);
  window.addEventListener('keyup', (e) => { keys[e.code] = false; }); const gl = document.querySelector('#gl');
  window.addEventListener('mousemove', (e) => { if (!live) return; mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = true; }); gl.addEventListener('mousedown', (e) => { if (!live) return; if (document.activeElement) document.activeElement.blur(); mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = true; pad.active = false; aim(); if (e.button === 0) place(); if (e.button === 2) act.turn(); }); gl.addEventListener('contextmenu', (e) => { if (live) e.preventDefault(); }); window.addEventListener('wheel', (e) => { if (live && !(e.target.closest && e.target.closest('#e-tools'))) cam.dist = clamp(cam.dist * (1 + e.deltaY * 0.0012), 12, 62); }, { passive: true });

  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new V3(0, 1, 0), 0), hit = new V3();
  function aim() { if (!mouse.in || pad.active) return; const r = gl.getBoundingClientRect(); ray.setFromCamera({ x: ((mouse.x - r.left) / r.width) * 2 - 1, y: 1 - ((mouse.y - r.top) / r.height) * 2 }, c.camera); plane.constant = -raise * 0.4; if (ray.ray.intersectPlane(plane, hit)) { cur.on = Math.abs(hit.x) < LIM + 1 && Math.abs(hit.z) < LIM + 1; cur.x = clamp(Math.round(hit.x), -LIM, LIM); cur.z = clamp(Math.round(hit.z), -LIM, LIM); } }
  let px = 0, pz = 0;
  return {
    use(p) { park = JSON.parse(JSON.stringify(p)); park.items ||= []; undo = []; redo = []; held = null; raise = 0; size = 0; rot = 1; tool = 'quarter'; cam.x = 0; cam.z = 4; cam.yaw = 0; cam.dist = 34; },
    get park() { return park; }, act, place, choose, cur, cam, get live() { return live; }, set aimAt(v) { mouse.in = false; [cur.x, cur.z] = v; cur.on = true; }, set turnTo(v) { rot = v; }, set raiseTo(v) { raise = v; },
    enter(env, again) { c = env; root.removeFromParent(); c.scene.add(root); live = true; ghostKey = ''; el.classList.add('active'); c.audio.setMode('edit'); arrow.position.set(park.start[0], 1, park.start[1]); arrow.rotation.y = park.start[2]; if (!again) { $('#e-name').value = park.name; palette(); bar(); hints(); cam.sx = cam.x; cam.sz = cam.z; cam.sy = cam.yaw; cam.sd = cam.dist; if (document.activeElement) document.activeElement.blur(); } },
    leave() { live = false; el.classList.remove('active'); root.removeFromParent(); for (const k in keys) keys[k] = false; if (dirty) { parks.save(park); dirty = false; } },
    frame(dt) {
      if (!c) return; const was = el.classList.contains('padon'); if (was !== pad.active) { el.classList.toggle('padon', pad.active); hints(); }
      const f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), q = (keys.KeyE ? 1 : 0) - (keys.KeyQ ? 1 : 0) + pad.lx, sp = cam.dist * 0.75 * dt, S = Math.sin(cam.yaw), C = Math.cos(cam.yaw); cam.yaw += q * 1.7 * dt; cam.x = clamp(cam.x + (s * C - f * S) * sp, -30, 30); cam.z = clamp(cam.z + (-s * S - f * C) * sp, -30, 30); cam.dist = clamp(cam.dist * (1 - pad.ly * dt), 12, 62);
      if (pad.active) { px += (pad.mx * C - pad.my * S) * 15 * dt; pz += (-pad.mx * S - pad.my * C) * 15 * dt; const ix = Math.trunc(px), iz = Math.trunc(pz); px -= ix; pz -= iz; cur.x = clamp(cur.x + ix, -LIM, LIM); cur.z = clamp(cur.z + iz, -LIM, LIM); cur.on = true; cam.x = damp(cam.x, cur.x, 3, dt); cam.z = damp(cam.z, cur.z, 3, dt); const h = pad.hit; if (h.a) place(); if (h.x) act.turn(); if (h.b) act.del(); if (h.y) act.take(); if (h.up) act.up(); if (h.down) act.down(); if (h.back) act.undo(); if (h.ls) act.size(); if (h.lb || h.rb) { const i = TOOLS.findIndex((t) => t.id === tool); choose(TOOLS[(i + (h.rb ? 1 : TOOLS.length - 1)) % TOOLS.length].id); } if (h.start) { act.skate(); return; } if (h.lt) { act.leave(); return; } }
      cam.sx = damp(cam.sx, cam.x, 9, dt); cam.sz = damp(cam.sz, cam.z, 9, dt); cam.sy = damp(cam.sy, cam.yaw, 9, dt); cam.sd = damp(cam.sd, cam.dist, 9, dt); const up = Math.sin(cam.tilt) * cam.sd, out = Math.cos(cam.tilt) * cam.sd; c.camera.position.set(cam.sx + Math.sin(cam.sy) * out, up, cam.sz + Math.cos(cam.sy) * out); c.camera.up.set(0, 1, 0); c.camera.lookAt(cam.sx, 0, cam.sz); c.camera.fov = 48; c.camera.updateProjectionMatrix(); c.camera.updateMatrixWorld(); aim();
      setGhost(); ghost.visible = cur.on; ghost.position.set(cur.x, 0, cur.z); const it = pick(); mark.visible = !!it && !!keys.KeyX; if (mark.visible) { const [w, d] = foot(it.p, it.r || 0); mark.scale.set(w + 0.1, 0.3, d + 0.1); mark.position.set(it.x, 0.3, it.z); }
    },
  };
}
