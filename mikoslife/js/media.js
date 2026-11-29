// ============================================================================
//  Which optional files are here. The owner's own media (songs, stations, field recordings, TV clips, home photos, some
//  paintings, logos) stays on their Mac and is never published, so a copy of the game on a web host must not ask for it.
//  data/media.json lists every file under audio/ and assets/ that ships (made by data/media_manifest.py from the files in git);
//  serve.py answers the same path with what is on disk, so locally everything is found as before.
//  has(path) / list(dir) are synchronous: this module waits for the list before anything that imports it runs.
// ============================================================================
const norm = p => String(p).replace(/^\.\//, '').replace(/\?.*$/, '');
let SET = new Set();
export const MEDIA = { local: false, count: 0 };
/* read the list again (the sound board adds files while the page is open) */
export async function refreshMedia() {
  try { const r = await fetch('data/media.json', { cache: 'no-cache' });
    if (r.ok) { const j = await r.json(); SET = new Set((j.files || []).map(norm)); MEDIA.local = !!j.local; MEDIA.count = SET.size; } } catch (e) { }
}
await refreshMedia();
/* is this file here? (a missing one is never requested, so no 404 in the console) */
export function has(path) { return SET.has(norm(path)); }
/* the files directly in a folder, by name ('audio/oneshots' → ['bark_1.m4a', …]) */
export function list(dir) {
  const d = norm(dir).replace(/\/$/, '') + '/'; const out = [];
  for (const f of SET) if (f.startsWith(d) && f.indexOf('/', d.length) < 0) out.push(f.slice(d.length));
  return out.sort();
}
/* the first of several candidates that is here, or null */
export function first(...paths) { for (const p of paths) if (has(p)) return p; return null; }
try { window.__mikoMedia = { has, list, MEDIA }; } catch (e) { }
