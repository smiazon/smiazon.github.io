// NIGHTLINE: the things every part of the game shares. main.js fills it in while starting.
export const G = { state: 'boot', session: null };
export function money(n) { return Math.round(n).toLocaleString('en-US'); }
export function fmt(t, d = 2) { if (t == null || !isFinite(t)) return '-:--.--'; const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s.toFixed(d).padStart(d ? 3 + d : 2, '0')}`; }
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'];
