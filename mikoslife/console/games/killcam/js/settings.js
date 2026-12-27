// Small choices that outlive a session.
const KEY = 'limitless.killcam.settings', OLD = 'kc_settings';
const DEF = { sound: 80, music: 55, fov: 82, motion: true, invert: false };
let stored = {};
try { stored = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(OLD) || '{}') || {}; } catch { /* private window */ }
export const settings = { ...DEF, ...stored };
for (const k in DEF) if (typeof settings[k] !== typeof DEF[k]) settings[k] = DEF[k]; // a value of the wrong kind counts as not set
if (stored.motion === undefined && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) settings.motion = false;
export const saveSettings = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* full or private */ } };
