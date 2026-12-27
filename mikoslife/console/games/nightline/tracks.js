// NIGHTLINE: the four circuits. Invented layouts: corners as [x, z, radius, width], hills as [x, z, height, reach].
export const TRACKS = {
  saltwharf: {
    mood: { top: [0.012, 0.022, 0.06], mid: [0.05, 0.045, 0.1], hor: [0.62, 0.2, 0.09], fog: [0.07, 0.036, 0.038], hemi: 1.5, hemiC: 0x8a7fb0, moon: 0.5, stars: 0.35, glow: 1.3, exp: 1.3, far: 0 },
    name: 'Saltwharf', place: 'Harbour street circuit', blurb: 'Walls all the way round. The tunnel is flat out if you are brave.', sky: 'drizzle', hour: 'dusk', width: 11.5, wall: 3.2, start: 250, laps: 3, style: 'harbour',
    v: [[0, 0, 60, 13], [470, -14, 34, 12], [500, 118, 60], [640, 200, 42], [650, 330, 34], [545, 372, 46], [500, 470, 22], [392, 476, 13, 13], [420, 350, 40], [330, 270, 60], [120, 262, 190], [-90, 330, 110], [-150, 296, 16, 12], [-184, 330, 16, 12], [-330, 320, 48], [-362, 200, 34], [-300, 150, 30], [-330, 78, 26], [-290, -14, 30, 13]],
    hills: [[600, 300, 15, 190], [420, 420, 7, 150]], tunnel: [0.475, 0.56],
    dress: { ground: [0.05, 0.05, 0.055], run: 'concrete', kerb: ['#e8e6df', '#d8892a'], lamp: [1.0, 0.56, 0.2], pole: 28 },
  },
  mirador: {
    mood: { top: [0.006, 0.012, 0.045], mid: [0.028, 0.034, 0.1], hor: [0.42, 0.15, 0.05], fog: [0.042, 0.026, 0.03], hemi: 1.5, hemiC: 0x7f86b8, moon: 1.3, stars: 1.3, glow: 0.5, exp: 1.32, far: 1 },
    name: 'Mirador', place: 'Desert, under floodlights', blurb: 'Two long straights and nowhere to hide on them.', sky: 'dry', hour: 'midnight', width: 15, wall: 21, start: 420, laps: 3, style: 'desert',
    v: [[-60, 0, 60, 16], [760, 0, 30, 16], [800, 96, 46], [930, 150, 70], [960, 330, 62], [800, 420, 34], [742, 330, 34], [620, 300, 60], [560, 450, 55], [640, 580, 40], [500, 668, 60], [-80, 640, 24, 16], [-96, 520, 40], [90, 440, 58], [120, 300, 60], [-40, 236, 44], [-140, 130, 60], [-150, 0, 46, 16]],
    hills: [[900, 260, 9, 210], [560, 560, 12, 240], [40, 380, 10, 200]], tunnel: null,
    dress: { ground: [0.17, 0.115, 0.07], run: 'asphalt', kerb: ['#f0ede4', '#2f8f8a'], lamp: [0.92, 0.95, 1.0], pole: 52 },
  },
  blackpine: {
    mood: { top: [0.008, 0.02, 0.028], mid: [0.03, 0.062, 0.072], hor: [0.1, 0.17, 0.17], fog: [0.036, 0.062, 0.066], hemi: 1.9, hemiC: 0x7fb0b4, moon: 0.6, stars: 0, glow: 0.15, exp: 1.34, far: 2 },
    name: 'Blackpine', place: 'Forest in the rain', blurb: 'Uphill, blind, then down through the trees faster than feels right.', sky: 'rain', hour: 'late', width: 12.5, wall: 12, start: 150, laps: 2, style: 'forest',
    v: [[0, 0, 26, 13], [220, -46, 90], [330, 80, 120], [560, 190, 200], [860, 250, 70], [930, 400, 80], [820, 520, 110], [640, 480, 60], [560, 600, 60], [660, 740, 70], [560, 860, 60], [390, 800, 90], [330, 640, 46], [420, 520, 60], [330, 400, 80], [130, 430, 90], [-40, 560, 70], [-200, 480, 80], [-180, 300, 120], [-120, 190, 18, 13], [-72, 214, 18, 13], [10, 160, 60]],
    hills: [[720, 260, 30, 290], [600, 760, 17, 220], [-120, 480, 20, 230], [330, 560, 10, 190]], tunnel: null,
    dress: { ground: [0.02, 0.04, 0.02], run: 'gravel', kerb: ['#dfe0da', '#a8382c'], lamp: [0.8, 0.95, 1.0], pole: 62 },
  },
  lantern: {
    mood: { top: [0.014, 0.018, 0.075], mid: [0.085, 0.045, 0.14], hor: [0.7, 0.26, 0.2], fog: [0.075, 0.04, 0.062], hemi: 1.6, hemiC: 0x9a86c0, moon: 1, stars: 0.6, glow: 1.0, exp: 1.3, far: 0 },
    name: 'Lantern Island', place: 'Park island in the river', blurb: 'Fast and narrow between the trees, with the city across the water.', sky: 'dry', hour: 'midnight', width: 12, wall: 8, start: 330, laps: 3, style: 'island',
    v: [[0, 0, 70, 13], [560, 20, 24, 12.5], [586, 66, 24, 12.5], [760, 90, 80], [920, 40, 13, 14], [905, 128, 34], [740, 190, 160], [600, 170, 30], [560, 214, 30], [330, 220, 120], [170, 184, 28], [130, 226, 28], [-120, 236, 150], [-330, 200, 60], [-372, 110, 24], [-330, 80, 22], [-300, 20, 40]],
    hills: [[420, 130, 5, 200], [-200, 120, 6, 180]], tunnel: null,
    dress: { ground: [0.018, 0.045, 0.022], run: 'grass', kerb: ['#efece2', '#3b6fb0'], lamp: [1.0, 0.72, 0.4], pole: 34 },
  },
};
export const TRACK_IDS = Object.keys(TRACKS);
/** height of the land, everywhere: smooth mounds, so road, grass and wheels always agree */
export function landOf(T) { const H = T.hills; return (x, z) => { let h = 0; for (let i = 0; i < H.length; i++) { const q = H[i], dx = (x - q[0]) / q[3], dz = (z - q[1]) / q[3], d = dx * dx + dz * dz; if (d < 7) h += q[2] * Math.exp(-d); } return h; }; }
