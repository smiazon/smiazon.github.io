// ============================================================================
//  The telescope (2026-12-13, the owner: "zoomed first-person view with a round vignette, scroll to zoom, stars at night";
//  "telescope from the balcony is lovely"). items.js's scope view (the brass ring, 5x, the wheel zooms, C closes) as a tool in the bag.
//  - At night, through it, the faint stars only a lens shows: a deeper sky of small ones behind wow.js's bright named stars (one Points
//    draw, only while it's up and the sun is down; the sky turns with the hour).
//  - In the flat, only out on the balcony (home.js room 'bal'): main.js lets the view out from her eyes there (S.scopeIn). Elsewhere
//    inside, a word: the balcony.
//  - Earned with 5 places (explore.js STATS.telescope) or given by a quest: either way it lands in the bag with its card.
// ============================================================================
import { register, give } from '../inventory.js';
import { S, THREE, scene, camera, uTime } from '../core.js';
import { APT } from '../world.js';
import { dog } from '../actors.js';
import { TOD } from '../daytime.js';
import { toggleScope } from '../items.js';
import { STATS, saveProgress } from '../progress.js';

export const onBalcony = () => { if (!S.indoor || !APT.toLocal) return false; const [u, v] = APT.toLocal(dog.pos.x, dog.pos.z); return u > -0.4 && u < 3.4 && v > 8.5 && v < 11.2; };
let ST = null, raf = 0;
function stars() { if (ST) return; const N = 2200, P = new Float32Array(N * 3), A = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) { const z = Math.random() * 1.9 - 0.9, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - z * z);
    P[i * 3] = Math.cos(a) * r; P[i * 3 + 1] = z; P[i * 3 + 2] = Math.sin(a) * r; const m = Math.pow(Math.random(), 3); A[i * 2] = 0.8 + m * 2.2; A[i * 2 + 1] = Math.random() * 6.28; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('a', new THREE.BufferAttribute(A, 2));
  ST = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uTime, uK: { value: 0 }, uZ: { value: 1 } }, transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec2 a;uniform float uTime,uZ;varying float vB;void main(){vec4 w=modelMatrix*vec4(position*3000.0,1.0);gl_Position=projectionMatrix*viewMatrix*w;
      vB=a.x*(0.75+0.25*sin(uTime*(1.3+a.y*0.4)+a.y*7.0));gl_PointSize=clamp(a.x*0.9*sqrt(uZ),1.0,4.0);}`,
    fragmentShader: `uniform float uK;varying float vB;void main(){vec2 d=gl_PointCoord-0.5;float r=dot(d,d);if(r>0.25)discard;float k=smoothstep(0.25,0.0,r);gl_FragColor=vec4(vec3(0.85,0.9,1.0)*k*vB*0.42*uK,1.0);}` }));
  ST.frustumCulled = false; ST.renderOrder = -7; ST.visible = false; ST.userData.noFig = true; scene.add(ST); }
let lastT = 0; setInterval(() => { if (S.scope && performance.now() - lastT > 400) { raf = 0; tick(); } }, 400);
/* (2026-12-13: a frame chain that stopped, a skipped frame, a hidden tab: started again, the old chain retired by its generation) */
function tick() { raf = 0; lastT = performance.now(); if (!ST) return; const night = Math.min(1, Math.max(0, (-TOD.el - 2) / 8)), on = !!S.scope && night > 0; ST.visible = on;
  if (S.scope && S.indoor && !onBalcony()) up(false);/* (walked back in off the balcony) */
  if (!S.scope) { S.scopeIn = false; return; } raf = requestAnimationFrame(tick); if (!on) return;
  ST.position.copy(camera.position); ST.rotation.set(0.79, (TOD.h / 24) * Math.PI * 2, 0);/* (the pole about 45 degrees up, turning with the hour) */
  ST.material.uniforms.uK.value = night; ST.material.uniforms.uZ.value = 62 / (S.scopeFov || 12); }
function say(t) { const m = document.getElementById('mode'); if (!m) return; m.textContent = t; m.style.opacity = 1; clearTimeout(say.t); say.t = setTimeout(() => { m.style.opacity = 0; }, 2200); }
function up(v) { if (v && S.indoor && !onBalcony()) { say('From the balcony'); return false; } S.scopeIn = !!(v && S.indoor); stars(); const r = toggleScope(v); if (r && !raf) raf = requestAnimationFrame(tick); if (!r) S.scopeIn = false; return r; }
register({ id: 'telescope', name: 'Telescope', takes: ['eyes', 'paws'],
  icon: '<path d="M8.2 22.1l25.7-9 3.1 7.9-25.8 9.1-3.1-8.3"/><path d="M34 13.2l5-2 3 8-5 2"/><path d="M8.1 22.3l-2.1.9 2.1 6 2.1-.8"/><path d="M22 26.3l-6 13.9M24 25.3l6 14.8M23 26.2v13.9"/>',/* (drawn in ink, 2026-12-14) */
  owned: () => !!STATS.telescope, onGive: () => { if (!STATS.telescope) { STATS.telescope = true; saveProgress(); } },
  active: () => !!S.scope, use: () => up(!S.scope), stop: () => up(false) });
addEventListener('miko-telescope', () => give('telescope'));/* (5 places: into the bag, its card, a free pocket) */
