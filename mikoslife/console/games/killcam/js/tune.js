// Live movement tuning. Open it from Settings, or press ` in a match; values persist.
// Every number that shapes how KILLCAM feels lives here.

export const DEFAULTS = {
  SENS: 1.0,          // mouse sensitivity multiplier
  WALK: 7.6,          // ground speed m/s
  RUN: 9.8,           // Snipers: running with Shift held m/s
  GRIP: 16,           // how fast you reach walk speed / stop (higher = snappier)
  GRAV: 26,           // gravity going up
  FALL: 1.18,         // gravity multiplier falling (snappier arcs)
  HANG: 0.62,         // gravity multiplier at the apex (airtime for spins)
  JUMP: 9.0,          // jump velocity
  CUT: 0.5,           // let go of Space early: upward velocity kept (short hops)
  DOUBLE: 8.6,        // double jump velocity
  AIR: 26,            // air acceleration
  BOARD_SPEED: 10.5,  // board cruise speed m/s (rolling never runs out)
  OLLIE: 8.4,         // ollie pop
  FLIP_POP: 10.8,     // kickflip pop (ollie + second Shift)
  LAUNCH_UP: 13.2,    // kickout vertical
  LAUNCH_FWD: 15,     // kickout forward
  WALL_UP: 8.8,       // wall-kick vertical
  WALL_OUT: 8.5,      // wall-kick push off the wall
  SLIDE: 11.5,        // slide entry speed
  SLIDE_GRIP: 1.6,    // slide friction (lower = longer slides)
  WALLRUN: 1.5,       // max wall-run time s
};

const RANGES = {
  SENS: [0.1, 5, 0.05], WALK: [5, 11, 0.1], RUN: [6, 14, 0.1], GRIP: [4, 30, 1], GRAV: [14, 40, 0.5], FALL: [1, 2, 0.02],
  HANG: [0.3, 1, 0.02], JUMP: [6, 13, 0.1], CUT: [0.2, 1, 0.05], DOUBLE: [5, 13, 0.1], AIR: [5, 60, 1],
  OLLIE: [5, 13, 0.1], FLIP_POP: [6, 16, 0.1], BOARD_SPEED: [6, 18, 0.5], LAUNCH_UP: [8, 20, 0.2], LAUNCH_FWD: [6, 26, 0.5],
  WALL_UP: [5, 13, 0.1], WALL_OUT: [3, 14, 0.5], SLIDE: [7, 18, 0.5], SLIDE_GRIP: [0.5, 6, 0.1], WALLRUN: [0.3, 4, 0.1],
};

const LABELS = {
  SENS: 'Look speed', WALK: 'Walk speed', RUN: 'Run speed', GRIP: 'Ground grip', GRAV: 'Gravity', FALL: 'Fall weight', HANG: 'Float at the top',
  JUMP: 'Jump', CUT: 'Short hop', DOUBLE: 'Double jump', AIR: 'Air control', OLLIE: 'Ollie pop', FLIP_POP: 'Kickflip pop',
  BOARD_SPEED: 'Board speed', LAUNCH_UP: 'Kickout height', LAUNCH_FWD: 'Kickout distance', WALL_UP: 'Wall-kick height',
  WALL_OUT: 'Wall-kick push', SLIDE: 'Slide speed', SLIDE_GRIP: 'Slide friction', WALLRUN: 'Wall-run time',
};

let stored = {};
try { stored = JSON.parse(localStorage.getItem('limitless.killcam.tune') || localStorage.getItem('kc_tune') || '{}') || {}; } catch { /* unreadable: start from defaults */ }
export const T = { ...DEFAULTS, ...stored };
for (const k in DEFAULTS) if (!Number.isFinite(T[k])) T[k] = DEFAULTS[k];

export const saveTune = () => { try { localStorage.setItem('limitless.killcam.tune', JSON.stringify(T)); } catch { /* full or private */ } };
const save = saveTune;

export function createTunePanel() {
  const el = document.createElement('div');
  el.id = 'tune';
  el.className = 'panel tune';
  el.innerHTML = `
    <div class="h-row"><span class="h">Movement feel</span><button class="btn sm" id="tune-close">Done</button></div>
    <div class="tune-rows">${Object.keys(DEFAULTS).map((k) => {
      const [min, max, step] = RANGES[k];
      return `<label class="tune-row"><span>${LABELS[k]}</span>
        <input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${T[k]}" />
        <b data-v="${k}">${(+T[k]).toFixed(step < 0.1 ? 2 : step < 1 ? 1 : 0)}</b></label>`;
    }).join('')}</div>
    <div class="row end"><button class="btn sm" id="tune-reset">Back to default</button></div>`;
  document.getElementById('app').appendChild(el);
  el.addEventListener('input', (e) => {
    const k = e.target.dataset.k;
    if (!k) return;
    T[k] = +e.target.value;
    const step = RANGES[k][2];
    el.querySelector(`[data-v="${k}"]`).textContent = T[k].toFixed(step < 0.1 ? 2 : step < 1 ? 1 : 0);
    save();
  });
  el.querySelector('#tune-reset').addEventListener('click', () => {
    Object.assign(T, DEFAULTS);
    save();
    el.querySelectorAll('input').forEach((i) => { i.value = T[i.dataset.k]; i.dispatchEvent(new Event('input', { bubbles: true })); });
  });
  el.querySelector('#tune-close').addEventListener('click', () => el.classList.remove('on'));
  return {
    get open() { return el.classList.contains('on'); },
    toggle(v) { if (v) el.querySelectorAll('input').forEach((i) => { i.value = T[i.dataset.k]; const st = RANGES[i.dataset.k][2]; el.querySelector(`[data-v="${i.dataset.k}"]`).textContent = (+T[i.dataset.k]).toFixed(st < 0.1 ? 2 : st < 1 ? 1 : 0); }); el.classList.toggle('on', v); },
  };
}
