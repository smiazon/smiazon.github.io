// Gives back what a thing held on the graphics card: its shapes, its bones, the pictures on its materials. A picture or shape that something else still uses
// is simply sent again the next time it is seen. Without this every match kept a dozen pictures of the one before (2026-12-28).
export function free(root, pics = true) {
  root.traverse((o) => {
    if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose();
    if (o.skeleton) o.skeleton.dispose();
    if (o.isInstancedMesh) o.dispose();
    if (o.isLight && o.shadow && o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; }
    if (pics && o.material) for (const m of [].concat(o.material)) {
      for (const k in m) { const v = m[k]; if (v && v.isTexture && !v.isRenderTargetTexture) v.dispose(); }
      if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u.value && u.value.isTexture && !u.value.isRenderTargetTexture && !u.value.isDepthTexture) u.value.dispose();
      m.dispose();
    }
  });
}
