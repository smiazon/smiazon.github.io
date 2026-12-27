// NIGHTLINE: the numbers behind each car body. body.js turns them into a surface. Metres, z forward, y up.
// nose, tail: bump = height of the point furthest out, rake above it, lip below it, top = height where it meets the bonnet or deck
// cab: windscreen foot, windscreen head, rear glass head, rear glass foot
const base = { nF: 3.6, nR: 4.4, crease: 0.66, tuck: 0.1, hump: [0.03, 0.05], taper: [0.12, 0.08], flare: [0.03, 0.05], crown: [0.05, 0.035], spine: 0.012, waistK: 0.93, tumble: 0.67, pillar: [1.98, 2.04], cEnd: 2.74, dive: 1 };
export const SHAPES = {
  kestrel: { ...base, L: 4.42, W: 1.88, wheelR: 0.345, zf: 1.34, zr: -1.28, roof: 1.29, cowl: 0.9, belt: 0.92, cab: [0.72, -0.08, -0.86, -1.72],
    nose: { bump: 0.46, rake: 0.55, lip: 0.35, top: 0.7, lampDrop: 0.095 }, tail: { bump: 0.7, rake: 0.35, lip: 0.28, top: 0.93, lampDrop: 0.13 }, front: 'quad', back: 'pair', kick: true },
  vandal: { ...base, L: 4.78, W: 1.98, wheelR: 0.375, zf: 1.5, zr: -1.36, roof: 1.33, cowl: 0.98, belt: 0.97, cab: [0.42, -0.26, -1.0, -1.78], nF: 5.2, nR: 5.5, crease: 0.7, tuck: 0.07, hump: [0.02, 0.075], taper: [0.06, 0.05], flare: [0.03, 0.06], crown: [0.045, 0.03], spine: 0.03, waistK: 0.9, tumble: 0.64, cEnd: 2.6,
    nose: { bump: 0.72, rake: 0.28, lip: 0.3, top: 0.88, lampDrop: 0.115 }, tail: { bump: 0.84, rake: 0.3, lip: 0.24, top: 0.98, lampDrop: 0.15 }, front: 'round', back: 'triple', kick: true },
  mirage: { ...base, L: 4.18, W: 1.82, wheelR: 0.335, zf: 1.3, zr: -1.24, roof: 1.37, cowl: 0.92, belt: 0.95, cab: [0.86, 0.06, -1.32, -1.93], nF: 3.3, crease: 0.68, hump: [0.03, 0.04], taper: [0.13, 0.06], flare: [0.035, 0.055], waistK: 0.95, tumble: 0.7, cEnd: 2.62, pillar: [1.9, 1.96],
    nose: { bump: 0.45, rake: 0.6, lip: 0.4, top: 0.72, lampDrop: 0.09 }, tail: { bump: 0.76, rake: 0.4, lip: 0.2, top: 0.96, lampDrop: 0.13 }, front: 'slash', back: 'bar' },
  halcyon: { ...base, L: 4.62, W: 2.02, wheelR: 0.355, zf: 1.38, zr: -1.36, roof: 1.14, cowl: 0.8, belt: 0.86, cab: [1.12, 0.12, -0.62, -1.5], nF: 3.0, nR: 5, crease: 0.58, tuck: 0.12, hump: [0.06, 0.05], taper: [0.16, 0.05], flare: [0.03, 0.06], crown: [0.02, 0.02], spine: 0, waistK: 0.88, tumble: 0.6, cEnd: 2.5, wedge: true, mid: true, noRear: false,
    nose: { bump: 0.38, rake: 0.7, lip: 0.6, top: 0.53, lampDrop: 0.045 }, tail: { bump: 0.76, rake: 0.3, lip: 0.4, top: 0.89, lampDrop: 0.14 }, front: 'eye', back: 'round', kick: true },
  wraith: { ...base, L: 4.72, W: 2.06, wheelR: 0.36, zf: 1.4, zr: -1.4, roof: 1.09, cowl: 0.77, belt: 0.83, cab: [1.3, 0.22, -0.55, -1.75], nF: 2.8, nR: 5.5, crease: 0.55, tuck: 0.14, hump: [0.09, 0.08], taper: [0.17, 0.04], flare: [0.03, 0.05], crown: [0.01, 0.02], spine: 0, waistK: 0.84, tumble: 0.56, cEnd: 2.45, wedge: true, mid: true,
    nose: { bump: 0.36, rake: 0.8, lip: 0.7, top: 0.5, lampDrop: 0.05 }, tail: { bump: 0.78, rake: 0.4, lip: 0.5, top: 0.88, lampDrop: 0.13 }, front: 'line', back: 'line', kick: true },
  cop: { ...base, L: 4.84, W: 1.92, wheelR: 0.36, zf: 1.46, zr: -1.4, roof: 1.45, cowl: 0.98, belt: 1.0, cab: [0.92, 0.18, -1.08, -1.72], nF: 4.4, nR: 5, crease: 0.72, taper: [0.09, 0.06], waistK: 0.94, tumble: 0.71, pillar: [1.9, 1.96], cEnd: 2.72,
    nose: { bump: 0.6, rake: 0.4, lip: 0.3, top: 0.82, lampDrop: 0.105 }, tail: { bump: 0.8, rake: 0.3, lip: 0.2, top: 1.0, lampDrop: 0.15 }, front: 'quad', back: 'block', cop: true },
  // everyday traffic
  saloon: { ...base, L: 4.55, W: 1.82, wheelR: 0.33, zf: 1.36, zr: -1.3, roof: 1.45, cowl: 0.97, belt: 0.98, cab: [0.98, 0.24, -0.98, -1.66], nF: 4, nR: 5, crease: 0.7, waistK: 0.95, tumble: 0.72, pillar: [1.88, 1.94], cEnd: 2.72, taper: [0.1, 0.07], hump: [0.01, 0.01],
    nose: { bump: 0.56, rake: 0.45, lip: 0.25, top: 0.8, lampDrop: 0.1 }, tail: { bump: 0.75, rake: 0.3, lip: 0.2, top: 1.0, lampDrop: 0.16 }, front: 'pixel', back: 'block' },
  hatch: { ...base, L: 3.95, W: 1.74, wheelR: 0.32, zf: 1.2, zr: -1.2, roof: 1.5, cowl: 1.0, belt: 1.0, cab: [0.94, 0.3, -1.4, -1.86], nF: 3.6, nR: 4.4, crease: 0.72, waistK: 0.96, tumble: 0.76, pillar: [1.84, 1.9], cEnd: 2.7, taper: [0.11, 0.05], hump: [0.01, 0.01],
    nose: { bump: 0.58, rake: 0.5, lip: 0.25, top: 0.84, lampDrop: 0.11 }, tail: { bump: 0.72, rake: 0.2, lip: 0.15, top: 1.0, lampDrop: 0.2 }, front: 'eye', back: 'block' },
  van: { ...base, L: 4.95, W: 1.98, wheelR: 0.355, zf: 1.6, zr: -1.5, roof: 2.02, cowl: 1.22, belt: 1.22, cab: [1.86, 1.12, -2.3, -2.42], nF: 4.6, nR: 7, crease: 0.8, waistK: 0.985, tumble: 0.88, pillar: [1.44, 1.5], cEnd: 1.52, noRear: true, taper: [0.07, 0.02], hump: [0, 0], crown: [0.03, 0.02],
    nose: { bump: 0.7, rake: 0.35, lip: 0.2, top: 1.08, lampDrop: 0.2 }, tail: { bump: 0.9, rake: 0.1, lip: 0.1, top: 1.22, lampDrop: 0.3 }, front: 'pixel', back: 'block' },
};
