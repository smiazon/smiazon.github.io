// Saves. Everything lives under limitless.killcam.*; what an older copy of the game left behind (kc_*) is still read.
export const store = {
  get(key, fallback = null, old = null) { try { const v = localStorage.getItem(`limitless.killcam.${key}`) ?? (old && localStorage.getItem(old)); return v === null || v === undefined ? fallback : JSON.parse(v); } catch { return fallback; } },
  set(key, v) { try { localStorage.setItem(`limitless.killcam.${key}`, JSON.stringify(v)); return true; } catch { return false; } },
};
