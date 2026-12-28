// The tag pistol: whoever a needle or a dart touches turns red from head to boots, gun too, and shows through every wall for three seconds.
// One flat red copy of the body, sharing its shape and its bones, drawn after everything else and in front of everything else.
import * as THREE from 'three';

export const TAG_TIME = 3;
const red = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 0.035, 0.03), fog: false }); red.depthFunc = THREE.AlwaysDepth;
const onBefore = red.onBeforeCompile; red.onBeforeCompile = function (s, r) { onBefore.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragColor.a = .5;'); }; // half see-through means a person: the press draws its line round them
red.customProgramCacheKey = () => 'tagged';

function dress(m) {
  const own = [], cards = []; m.traverse((o) => { if (!o.isMesh || o.userData.tag) return; o.userData.card ? cards.push(o) : own.push(o); });
  const veils = own.filter((o) => o.geometry.attributes.position && !o.material.transparent).map((o) => { const v = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, red) : new THREE.Mesh(o.geometry, red); if (o.isSkinnedMesh) v.bind(o.skeleton, o.bindMatrix); v.userData.tag = true; v.renderOrder = 20; v.frustumCulled = false; v.castShadow = false; v.visible = false; o.add(v); return [v, o]; });
  return { veils, cards: cards.map((c) => [c, c.material.color.clone()]), on: false };
}
const flip = (d, on) => { if (d.on === on) return; d.on = on; for (const [v] of d.veils) v.visible = on; for (const [c, k] of d.cards) on ? c.material.color.setRGB(1, 0.06, 0.05) : c.material.color.copy(k); };

export function createTags(bots) {
  const kept = new Map();
  return {
    mark(w, now) { w.tagT = now + TAG_TIME; w.markT = Math.max(w.markT || 0, w.tagT); },
    update(now) { for (const w of bots) { const on = !!(w.alive && w.tagT > now); let d = kept.get(w.mesh); if (on) for (const [v, o] of (d || kept.set(w.mesh, d = dress(w.mesh)).get(w.mesh)).veils) if (v.geometry !== o.geometry) v.geometry = o.geometry; if (d) flip(d, on); if (!w.alive) w.tagT = 0; } },
    off() { for (const d of kept.values()) flip(d, false); }, // the films show people as they are
    get n() { let k = 0; for (const d of kept.values()) k += d.on; return k; },
  };
}
