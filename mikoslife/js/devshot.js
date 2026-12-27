// ============================================================================
//  DEV: a picture with its address (2026-12-26, the owner: "In dev mode create a screenshot button hotkey where it shows the location and coordinates
//  of where the screenshot is taken place so we can quickly get them downloaded to the folder and give it to Claude to fix the issues").
//  K, once the dev panel (` or F2) has been opened: what is on the screen goes into screenshots/ beside the game as one JPEG with a strip under it: the
//  place, Miko's x y z, the camera and what it looks at, the hour, the glasses. The same line is copied, and kept in screenshots/list.md.
//  Where the game isn't served by serve.py, the browser downloads the picture instead.
// ============================================================================
import { THREE, S, camera, renderer, STYLES } from './core.js';
import { APT, streetAt, ZONE_NAMES, zoneAt } from './world.js';
import { dog } from './actors.js';
import { CLK, fmtClock } from './daytime.js';

const n1 = v => (Math.round(v * 10) / 10).toString(), _v = new THREE.Vector3();
let busy = false, flash = null;
export function shotInfo(place) { const inn = !!S.indoor, C = camera.position, f = camera.getWorldDirection(_v), p = S.fly ? C : dog.pos, l = 8, look = [C.x + f.x * l, C.y + f.y * l, C.z + f.z * l];
  let st = place || ''; if (!st) { if (inn) st = 'Home'; else { try { st = streetAt(p.x, p.z) || ''; } catch (e) {} if (!st) { const z = ZONE_NAMES[zoneAt(p.x, p.z)]; st = z ? z[0] : 'Montréal'; } } }
  let uv = ''; if (inn && APT && APT.group) { const q = APT.group.worldToLocal(p.clone()); uv = ` (flat ${n1(q.x)}, ${n1(q.z)})`; }
  const deg = Math.round(((Math.atan2(f.x, -f.z) * 180 / Math.PI) + 360) % 360), lk = STYLES[S.pal];
  return { place: st, line: `${st} · Miko x ${n1(p.x)} y ${n1(p.y)} z ${n1(p.z)}${uv} · camera ${C.toArray().map(n1).join(', ')} looking at ${look.map(n1).join(', ')} (${deg}°) · ${fmtClock(CLK.h)} · ${lk ? lk.name || '' : ''}` }; }
const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'montreal';
/* render: draws the frame again, so the picture is there to be read (core.js renderFrame) */
export async function devShot(render, toast) { if (busy) return; busy = true; try { const I = shotInfo(), src = renderer.domElement; render(); const w = src.width, h = src.height, k = Math.max(1, w / 1400), bar = Math.round(64 * k), c = document.createElement('canvas'); c.width = w; c.height = h + bar; const g = c.getContext('2d'); g.drawImage(src, 0, 0);
    g.fillStyle = '#efe8da'; g.fillRect(0, h, w, bar); g.fillStyle = '#1f1d1a'; g.textBaseline = 'middle'; const [a, ...b] = I.line.split(' · '); g.font = `600 ${Math.round(20 * k)}px "Literata",Georgia,serif`; g.fillText(a, 16 * k, h + bar * 0.3); let fs = 15 * k; g.font = `500 ${fs}px "Figtree",sans-serif`; const t = b.join('  ·  '); while (g.measureText(t).width > w - 32 * k && fs > 7) { fs -= 0.5; g.font = `500 ${fs}px "Figtree",sans-serif`; } g.fillText(t, 16 * k, h + bar * 0.72);
    const d = new Date(), z = v => String(v).padStart(2, '0'), name = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}_${slug(I.place)}_x${Math.round(S.fly ? camera.position.x : dog.pos.x)}_z${Math.round(S.fly ? camera.position.z : dog.pos.z)}`.replace(/_x-/, '_xm').replace(/_z-/, '_zm');
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92)); let where = ''; try { const r = await fetch(`/__shot?name=${name}&line=${encodeURIComponent(I.line)}`, { method: 'POST', body: blob }); if (r.ok) where = 'screenshots/' + name + '.jpg'; } catch (e) {}
    if (!where) { const u = URL.createObjectURL(blob), q = document.createElement('a'); q.href = u; q.download = name + '.jpg'; document.body.appendChild(q); q.click(); q.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); where = 'Downloads/' + name + '.jpg'; }
    try { await navigator.clipboard.writeText(`${where}\n${I.line}`); } catch (e) {}
    if (!flash) { flash = document.createElement('div'); flash.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:9999;transition:opacity .35s'; document.body.appendChild(flash); } flash.style.transition = 'none'; flash.style.opacity = 0.5; requestAnimationFrame(() => requestAnimationFrame(() => { flash.style.transition = 'opacity .35s'; flash.style.opacity = 0; }));
    toast(`<b>Picture saved</b><br><span style="font-size:13px;opacity:.85">${where}</span><br><span style="display:block;margin:4px auto 0;max-width:min(84vw,560px);white-space:normal;font-size:13px;line-height:1.35">${I.line}</span>`, 5000); return { where, line: I.line }; } catch (e) { console.warn('[devshot]', e); toast('The picture did not save', 2500); } finally { busy = false; } }
/* the key: once the dev panel has been opened (its own switch, "screenshot key"), anywhere, over menus too; with an instrument in hand K is a note, so Shift+K */
export function initShot(render, toast) { addEventListener('keydown', e => { if (e.code !== 'KeyK' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return; const D = window.__mikoDev || {}; if (!S.dev && !D.shot) return; if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return; if (!e.shiftKey && S.busy && S.busy()) return;
    e.preventDefault(); e.stopImmediatePropagation(); devShot(render, toast); }, true); }
