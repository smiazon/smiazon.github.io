// A living palette: one anchor hue per map, drifting gently around it.
// Every accent is derived from the same hue, so colors change but always match.
import * as THREE from 'three';

let anchor = 260;
let drift = 0;
let current = anchor;
const root = document.documentElement;

export const palette = {
  setAnchor(h) { anchor = h; },
  get hue() { return current; },
  update(t) {
    // slow, breathing drift: ±28° over ~40s
    drift = Math.sin(t * 0.00016) * 22 + Math.sin(t * 0.00041) * 6;
    current = (anchor + drift + 360) % 360;
    root.style.setProperty('--h', current.toFixed(1));
  },
  // three.js color from the same family (offset in degrees, lightness/sat 0..1)
  color(offset = 0, s = 0.62, l = 0.66) {
    return new THREE.Color().setHSL((((current + offset) % 360) + 360) % 360 / 360, s, l);
  },
  css(offset = 0, l = 0.78, c = 0.13) {
    return `oklch(${l} ${c} ${(current + offset).toFixed(1)})`;
  },
};
