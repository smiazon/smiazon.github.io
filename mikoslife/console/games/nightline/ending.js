// NIGHTLINE: the crown is won. Everyone parks by the water and the sun comes up.
import { G } from './g.js';
import { B, DOCK_X } from './city.js';
import { RACES, writeSave } from './data.js';
import { seasonLine, newSeason } from './career.js';
import { spawnPlayer, spawnRival, dropRacer, endSession } from './drive.js';
let end = null;
export function beginEnding() {
  endSession(); const W = G.world; W.go('city'); const z0 = 7 * B + 6, cars = []; ['juno', 'duke', 'kit', null, 'ozzy', 'ines', 'sable'].forEach((id, i) => { const z = z0 + (i - 3) * 4.6, x = DOCK_X - 6 - Math.abs(i - 3) * 0.5, r = id ? spawnRival(id, x, z, Math.PI / 2 + (i - 3) * 0.02) : spawnPlayer(x, z, Math.PI / 2); r.car.frozen = true; r.car.syncModel(0, W.city); r.model.setHead(0.4); r.model.beam.visible = false; r.model.glow.visible = false; cars.push(r); });
  W.wx.drift = false; W.wx.set('dry', 'late', true); end = { t: 0, cars, z: z0, i: -1, lines: ['Nobody planned it. One by one, everyone parked by the water.', 'Duke brought coffee. Ozzy brought half a bumper.', seasonLine(G.save), 'Sable threw you the keys to the city. They do not open anything.', 'Port Halcyon, first light.'] }; G.setState('ending'); document.getElementById('endLines').style.opacity = 0;
}
export function updateEnding(dt) {
  const e = end, W = G.world, cam = G.camera; if (!e) return; e.t += dt; if (e.t > 2 && W.wx.hour !== 'dawn') W.wx.set('dry', 'dawn'); W.wx.update(dt, cam.position, null, 0, 0.55); W.sky.material.uniforms.uSun.value = Math.min(1, Math.max(0, (e.t - 5) / 16));
  const k = Math.min(1, e.t / 34), q = k * k * (3 - 2 * k); cam.position.set(DOCK_X - 21 + q * 3, 2 + q * 2.2, e.z - 15 + q * 14); cam.lookAt(DOCK_X + 40, 2.8 + q * 0.4, e.z + 6 - q * 5); cam.fov = 46; cam.updateProjectionMatrix(); W.lamps(e.cars[3].car.pos);
  const i = Math.floor((e.t - 2.5) / 5.6), el = document.getElementById('endLines'); if (e.t > 2.5) { if (i !== e.i && i < e.lines.length) { e.i = i; el.textContent = e.lines[i]; } const p = (e.t - 2.5) % 5.6; el.style.opacity = i >= e.lines.length - 1 ? 1 : p < 4.4 ? 1 : 0; }
  if (G.input.ok || G.input.back) e.t = Math.max(e.t, 2.5 + (Math.max(0, i) + 1) * 5.6);
  if (e.t > 2.5 + 5.6 * e.lines.length && !e.out) { e.out = true; G.save.ended = true; newSeason(G.save); writeSave(G.save); G.fade(() => { e.cars.forEach(dropRacer); end = null; W.sky.material.uniforms.uSun.value = 0; G.setState('home'); }); }
}
export const crownWon = () => !!G.save.wins.crown && RACES.length > 0;
