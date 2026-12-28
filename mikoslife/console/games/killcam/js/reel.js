// Keeping things: ghosts of your best runs, and a reel of saved killcams small enough to live in the browser.
import { thing } from './profile.js';

const b64 = (a) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const un = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const get = (k) => { try { return JSON.parse(localStorage.getItem(`limitless.killcam.${k}`) || localStorage.getItem(`kc_${k}`)); } catch { return null; } };
const put = (k, v) => { try { localStorage.setItem(`limitless.killcam.${k}`, JSON.stringify(v)); return true; } catch { return false; } };
const r2 = (v) => Math.round(v * 100) / 100;

// ---- ghosts ----
const GH = 'ghosts', ghosts = () => thing(get(GH));
export function loadGhost(id) {
  const g = ghosts()[id]; if (!g) return null;
  try { const a = un(g.p, Int16Array), path = []; for (let i = 0; i + 3 < a.length; i += 4) path.push([a[i] / 128, a[i + 1] / 128, a[i + 2] / 128, a[i + 3] / 1000]); return { t: g.t, splits: g.s || [], path }; } catch { return null; }
}
export function saveGhost(id, { t, path, splits }) {
  const all = ghosts(), a = new Int16Array(path.length * 4);
  path.forEach((p, i) => { a[i * 4] = p[0] * 128; a[i * 4 + 1] = p[1] * 128; a[i * 4 + 2] = p[2] * 128; a[i * 4 + 3] = Math.atan2(Math.sin(p[3]), Math.cos(p[3])) * 1000; });
  if (/^n\d/.test(id)) for (const k in all) if (/^n\d/.test(k)) delete all[k]; // only tonight's ghost is worth keeping
  all[id] = { t, s: splits, p: b64(a) }; put(GH, all);
}

// ---- clips ----
const RK = 'reel', MAX = 8, F = 13;
// what is there and can be played; anything else in that slot is ignored
export const reel = () => { const l = get(RK); return Array.isArray(l) ? l.filter((c) => c && c.id && c.n > 0 && typeof c.f === 'string' && typeof c.w === 'string' && Array.isArray(c.kinds)) : []; };
export function pack(c, thumb) {
  const fr = []; let last = -1; for (const f of c.frames) if (f.t - last >= 1 / 32 || Math.abs(f.t - c.shotT) < 0.009 || Math.abs(f.t - c.killT) < 0.009) { fr.push(f); last = f.t; }
  const n = c.kinds.length, a = new Float32Array(fr.length * F), w = new Int16Array(fr.length * n * 6), t0 = fr[0].t;
  fr.forEach((f, i) => { a.set([f.t - t0, f.x, f.y, f.z, f.yaw, f.pitch, f.vy, f.sp, f.cr, f.w, f.sc | (f.b << 1) | (f.air << 2) | (f.sl << 3) | (f.h << 4) | ((f.wr + 1) << 5), f.fl, f.bf || 0], i * F); for (let k = 0; k < n; k++) for (let j = 0; j < 6; j++) { const v = f.wt[k * 6 + j]; w[(i * n + k) * 6 + j] = j < 3 ? v * 64 : j === 3 ? Math.atan2(Math.sin(v), Math.cos(v)) * 1000 : v * 100; } });
  const v = (p) => [r2(p.x ?? p[0]), r2(p.y ?? p[1]), r2(p.z ?? p[2])];
  return { v: 1, id: Date.now().toString(36), at: Date.now(), title: c.title, sub: c.sub, score: c.score, map: c.mapId, thumb, kinds: c.kinds, guns: c.guns, wrap: c.wrap, boss: c.boss, who: c.who, word: c.word, col: c.col, cols: c.cols, by: c.by, thrown: c.thrown, ki: c.ki, shotT: c.shotT - t0, killT: c.killT - t0, n: fr.length, f: b64(a), w: b64(w), pr: fr.map((f) => f.pr.map((q) => q.map(r2))), bo: c.boss ? fr.map((f) => f.boss && f.boss.map(r2)) : null, shots: c.shots.map((s) => ({ t: s.t - t0, w: s.w, bot: s.bot, path: s.path.length > 60 ? s.path.filter((_, i) => i % 3 === 0 || i === s.path.length - 1).map(v) : s.path.map(v) })), kills: c.kills.map((k) => ({ t: k.t - t0, i: k.i, kind: k.kind, pos: v(k.pos), dir: v(k.dir) })) };
}
export function unpack(p) {
  const a = un(p.f, Float32Array), w = un(p.w, Int16Array), n = p.kinds.length, frames = [];
  for (let i = 0; i < p.n; i++) { const o = i * F, fl = a[o + 10], wt = new Float32Array(n * 6); for (let k = 0; k < n; k++) for (let j = 0; j < 6; j++) { const q = w[(i * n + k) * 6 + j]; wt[k * 6 + j] = j < 3 ? q / 64 : j === 3 ? q / 1000 : q / 100; } frames.push({ t: a[o], x: a[o + 1], y: a[o + 2], z: a[o + 3], yaw: a[o + 4], pitch: a[o + 5], vy: a[o + 6], sp: a[o + 7], cr: a[o + 8], w: a[o + 9], sc: fl & 1, b: (fl >> 1) & 1, air: (fl >> 2) & 1, sl: (fl >> 3) & 1, h: (fl >> 4) & 1, wr: ((fl >> 5) & 3) - 1, fl: a[o + 11], bf: a[o + 12], wt, pr: p.pr[i] || [], boss: p.bo ? p.bo[i] : null }); }
  return { frames, shots: p.shots, kills: p.kills, shotT: p.shotT, killT: p.killT, ki: p.ki, thrown: p.thrown, title: p.title, sub: p.sub, score: p.score, mapId: p.map, kinds: p.kinds, guns: p.guns, wrap: p.wrap, boss: p.boss, who: p.who, word: p.word, col: p.col, cols: p.cols, by: p.by };
}
/** keeps a clip, in place of another one if you name it. 'kept', 'full' (eight already) or 'noroom' (the browser is out of space). When it is not kept, nothing has changed */
export function saveClip(p, instead) {
  const l = reel(), i = instead ? l.findIndex((c) => c.id === instead) : -1;
  if (i >= 0) l.splice(i, 1); else if (l.length >= MAX) return 'full';
  l.unshift(p);
  return put(RK, l) ? 'kept' : 'noroom';
}
export const dropClip = (id) => { const l = reel().filter((c) => c.id !== id); put(RK, l); return l; };

// ---- a clip as a video file, made on this machine ----
export function canFilm() { return typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream; }
export function film(gl, { title, sub, who }) {
  const W = 1280, H = 720, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), out = [];
  const type = ['video/mp4;codecs=avc1.42E01F', 'video/webm;codecs=vp9', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)), rec = new MediaRecorder(c.captureStream(60), { mimeType: type, videoBitsPerSecond: 7e6 });
  rec.ondataavailable = (e) => e.data.size && out.push(e.data); rec.start(250); let card = 0;
  const font = '"Avenir Next Condensed", "Arial Narrow", "Roboto Condensed", sans-serif';
  return {
    frame(on) {
      const s = Math.max(W / gl.width, H / gl.height), w = gl.width * s, h = gl.height * s; x.drawImage(gl, (W - w) / 2, (H - h) / 2, w, h);
      x.fillStyle = '#000'; x.fillRect(0, 0, W, 56); x.fillRect(0, H - 56, W, 56); x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = `700 26px ${font}`; x.fillText('KILLCAM', 28, 37); x.font = `500 18px ${font}`; x.globalAlpha = 0.7; x.fillText(who, 148, 36); x.globalAlpha = 1;
      if (on) { card = Math.min(1, card + 0.08); x.globalAlpha = card; x.textAlign = 'center'; x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 18; x.font = `700 68px ${font}`; x.fillText(title.toUpperCase(), W / 2, H - 128); x.font = `500 22px ${font}`; x.fillText(sub, W / 2, H - 88); x.shadowBlur = 0; x.globalAlpha = 1; }
    },
    stop: () => new Promise((r) => { rec.onstop = () => r({ blob: new Blob(out, { type }), ext: type.startsWith('video/mp4') ? 'mp4' : 'webm' }); rec.stop(); }),
  };
}
