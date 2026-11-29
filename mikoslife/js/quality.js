// ============================================================================
//  Quality tier and touch: decided once, before anything is built.
//  low  = phones and small-memory devices: shorter view, fewer people and trees, smaller textures, no far city, lighter shows.
//  high = everything (desktop, unchanged).
//  Chosen by itself (touch + small screen, iOS, navigator.deviceMemory <= 4); ?quality=low|high overrides it.
//  Touch controls show on a touch-first device (coarse primary pointer); ?touch=1|0 overrides it.
// ============================================================================
const qs = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(''); } })();
const ua = navigator.userAgent || '';
const mm = q => { try { return matchMedia(q).matches; } catch (e) { return false; } };
const iOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1);
const coarse = mm('(pointer: coarse)');
const small = Math.min(screen.width || 9999, screen.height || 9999) <= 900;
const mem = +navigator.deviceMemory || 0;
const why = [];
if (iOS) why.push('ios'); if (coarse && small) why.push('small touch screen'); if (mem && mem <= 4) why.push('memory ' + mem + ' GB');
const qp = (qs.get('quality') || '').toLowerCase(), tp = qs.get('touch');
const low = qp === 'low' ? true : qp === 'high' ? false : why.length > 0;
const touch = tp === '1' ? true : tp === '0' ? false : (coarse || (iOS && (navigator.maxTouchPoints || 0) > 0));

export const Q = {
  low, touch, iOS, why: qp ? 'url' : why.join(', ') || 'desktop',
  /* the knobs: every place that reads one keeps its desktop value when high */
  viewMul: low ? 0.8 : 4,        // core.js S.viewMul: far draw distance multiplier
  texMax: low ? 1024 : 0,        // largest side of a loaded photo texture (0: as is)
  farCity: !low,                 // world.js buildFarCity: the city past the map (Mount Royal, far towers)
  people: low ? 0.5 : 1,         // walkers, idle people, animals
  trees: low ? 0.55 : 1,         // tree draw ranges
  sparks: low ? 0.35 : 1,        // fireworks
  drones: !low,                  // the drone show
  freeImages: low,               // let loaded images go once on the GPU
  weld: low,                     // core.js Batch: props, glows and paint share corner vertices (flat shaded: the same picture, a third the vertices)
  texCap: low ? 2048 : 0,        // core.js: any image or canvas texture drawn down to this on its long side as it goes to the GPU (1024 blurred the paths' ground map)
};
try { window.__mikoQ = Q; } catch (e) { }
document.documentElement.classList.toggle('q-low', low);
document.documentElement.classList.toggle('touch', touch);
console.info('[quality]', low ? 'low' : 'high', '(' + Q.why + ')', touch ? '· touch' : '');

/* a photo texture, read from a file: on low it is drawn down to Q.texMax on its long side, so neither the decoded image nor the
   GPU copy is ever full size (the downtown photo pages are 4096 px: 67 MB each decoded). Desktop: THREE.TextureLoader as before. */
export function loadTex(THREE, url, onLoad, max) {
  const cap = Q.texMax ? Math.max(Q.texMax, max || 0) : 0;
  if (!cap) return new THREE.TextureLoader().load(url, onLoad);
  const t = new THREE.Texture(); const im = new Image(); im.decoding = 'async';
  im.onload = () => {
    const s = Math.min(1, cap / Math.max(im.naturalWidth, im.naturalHeight));
    if (s < 1) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * s)); c.height = Math.max(1, Math.round(im.naturalHeight * s));
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); t.image = c; t.userData.fromFile = true; }
    else t.image = im;
    t.needsUpdate = true; if (onLoad) onLoad(t);
  };
  im.onerror = () => { console.info('[quality] texture not found', url); };
  im.src = url; return t;
}

/* low: once a file's image is on the GPU, the page's own copy goes (iOS keeps a decoded image in the tab's memory for as long as it is
   referenced). Only plain images and bitmaps from files: canvases are drawn on again, videos play. A freed texture can't be uploaded
   again; on a lost GPU context the game reloads anyway (main.js). */
export function freeUploadedImages(renderer, scene) {
  if (!Q.freeImages) return 0; let n = 0; const seen = new Set();
  const look = t => {
    if (!t || !t.isTexture || seen.has(t)) return; seen.add(t); const im = t.image;
    if (!im || t.userData.freed || t.isVideoTexture || t.isDataTexture || t.isCompressedTexture) return;
    const isImg = (typeof HTMLImageElement !== 'undefined' && im instanceof HTMLImageElement) || (typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap) || (typeof HTMLCanvasElement !== 'undefined' && im instanceof HTMLCanvasElement && t.userData.fromFile);
    if (!isImg || t.version === 0) return; const p = renderer.properties.get(t); if (!p || !p.__webglTexture || p.__version !== t.version) return;
    const w = im.width, h = im.height; try { if (im.close) im.close(); } catch (e) { }
    t.image = { width: w, height: h }; t.userData.freed = true; n++;
  };
  scene.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) { for (const k in m) { const v = m[k]; if (v && v.isTexture) look(v); } if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k] && m.uniforms[k].value; if (v && v.isTexture) look(v); } } });
  return n;
}
