// ============================================================================
//  Miko's photos (2026-12-13, the owner: the polaroid camera's prints, kept for the phone's Photos app). IndexedDB, never localStorage:
//  each print is a JPEG blob with when and where. A small API, so the phone (js/phone/) reads them without knowing how they're kept:
//    savePhoto(blob | canvas | dataURL, {where}) → id      listPhotos() → [{id, t, where}] newest first
//    getPhoto(id) → {id, t, where, blob}                   photoURL(id) → an object URL (revoke it when done)
//    photoCount() → n                                      clearPhotos() (a new game: save.js onWipe)
//  A 'miko-photo' event goes out on each new one ({detail:{id, t, where}}). PH.off: tests turn writing off.
// ============================================================================
const DB = 'miko.photos', STORE = 'prints', MAX = 400;
export const PH = { off: false, db: null };
function open() {
  if (PH.db) return PH.db;
  PH.db = new Promise((res, rej) => { let r; try { r = indexedDB.open(DB, 1); } catch (e) { rej(e); return; }
    r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true }).createIndex('t', 't'); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  PH.db.catch(() => { PH.db = null; }); return PH.db; }
const tx = async (mode, f) => { const d = await open(); return new Promise((res, rej) => { const t = d.transaction(STORE, mode), s = t.objectStore(STORE); let out; const q = f(s); if (q) q.onsuccess = () => { out = q.result; }; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); };
const toBlob = src => new Promise(res => { if (src instanceof Blob) return res(src);
  if (src && src.toBlob) return src.toBlob(b => res(b), 'image/jpeg', 0.86);
  if (typeof src === 'string' && src.startsWith('data:')) return fetch(src).then(r => r.blob()).then(res, () => res(null)); res(null); });

export async function savePhoto(src, meta = {}) {
  if (PH.off) return null; const blob = await toBlob(src); if (!blob) return null;
  const rec = { t: Date.now(), where: meta.where || '', w: meta.w || 0, blob };
  try { const id = await tx('readwrite', s => s.add(rec)); dispatchEvent(new CustomEvent('miko-photo', { detail: { id, t: rec.t, where: rec.where } }));
    photoCount().then(n => { if (n > MAX) tx('readwrite', s => { const c = s.openCursor(); let k = n - MAX; c.onsuccess = () => { const cur = c.result; if (cur && k-- > 0) { cur.delete(); cur.continue(); } }; }); });/* (the oldest go first past MAX) */
    return id; } catch (e) { console.warn('[photos]', e); return null; } }
export async function listPhotos() { try { const all = await tx('readonly', s => s.getAll()); return (all || []).map(p => ({ id: p.id, t: p.t, where: p.where })).sort((a, b) => b.t - a.t); } catch (e) { return []; } }
export async function getPhoto(id) { try { return await tx('readonly', s => s.get(id)) || null; } catch (e) { return null; } }
export async function photoURL(id) { const p = await getPhoto(id); return p && p.blob ? URL.createObjectURL(p.blob) : null; }
export async function photoCount() { try { return await tx('readonly', s => s.count()) || 0; } catch (e) { return 0; } }
export async function clearPhotos() { try { await tx('readwrite', s => s.clear()); } catch (e) {} }
