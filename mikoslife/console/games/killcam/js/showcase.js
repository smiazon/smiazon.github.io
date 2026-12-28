// Your gun, side on, in the camo you are looking at. Drawn once by the game's own renderer and kept as a picture.
import * as THREE from 'three';
import { buildWeapon } from './models.js';

const W = 1120, H = 400, kept = new Map(); let rt = null, scene, cam, buf;
const LUT = Uint8ClampedArray.from({ length: 256 }, (_, i) => { const v = i / 255; return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); });
export function gunPic(renderer, id, wrap, fit = []) {
  const key = `${id} ${wrap} ${fit.join()}`; if (kept.has(key)) return kept.get(key);
  if (!rt) { rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }); buf = new Uint8Array(W * H * 4); scene = new THREE.Scene(); cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 20); const s = new THREE.DirectionalLight('#fff', 3); s.position.set(2.4, 3, -1); scene.add(s, s.target, new THREE.AmbientLight('#fff', 1.2)); }
  const g = buildWeapon(id, '#8f8cf0', wrap, { fit, show: true }), b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), l = (b.max.z - b.min.z) * 0.52, h = Math.max((b.max.y - b.min.y) * 0.54, l * H / W), k = h * W / H; scene.add(g);
  cam.left = -k; cam.right = k; cam.top = h; cam.bottom = -h; cam.updateProjectionMatrix(); cam.position.set(c.x + 5, c.y, c.z); cam.lookAt(c);
  const was = renderer.getRenderTarget(), col = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha(), tm = renderer.toneMapping, au = renderer.autoClear, sh = renderer.shadowMap.enabled; renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = false; renderer.setClearColor(0, 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, W, H, buf);
  renderer.setRenderTarget(was); renderer.setClearColor(col, al); renderer.toneMapping = tm; renderer.autoClear = au; renderer.shadowMap.enabled = sh; scene.remove(g); g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  const v = document.createElement('canvas'); v.width = W; v.height = H; const x = v.getContext('2d'), im = x.createImageData(W, H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const p = ((H - 1 - j) * W + i) * 4, q = (j * W + i) * 4, a = Math.min(1, buf[p + 3] / 127); if (a > 0) { im.data[q] = LUT[Math.min(255, buf[p] / a | 0)]; im.data[q + 1] = LUT[Math.min(255, buf[p + 1] / a | 0)]; im.data[q + 2] = LUT[Math.min(255, buf[p + 2] / a | 0)]; im.data[q + 3] = a * 255; } } // guns are written at half alpha, for the outline
  x.putImageData(im, 0, 0); const u = v.toDataURL('image/webp', 0.9); if (kept.size > 90) kept.delete(kept.keys().next().value); kept.set(key, u); return u;
}
