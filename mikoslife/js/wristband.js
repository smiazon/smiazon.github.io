// ============================================================================
//  The crowds' lit wristbands (2026-12-25, the owner: "make the wristband glowing smaller and actually be on the wrist"). One small lit strap per wrist,
//  7 cm across the forearm and turned with it, a faint glow close round it and no more. The people are drawings seen from five fixed sides
//  (chars2d.js), so a point in the round lands beside the arm: flatWrist() gives the wrist where it is drawn. Far away a strap is a dot.
//  The carnival's stage and deck (carnshow.js) and the Saint-Paul festival (festival.js) share it; one draw per crowd.
// ============================================================================
import { THREE, scene, renderer, OVU } from './core.js';
import { toOvl } from './fireworks.js';
import { flatWrist } from './chars2d.js';

const _sz = new THREE.Vector2(), _v = new THREE.Vector3(), W = { ang: 1.571, vis: 1 };
export class Wristbands {
  constructor(n, name, ovl = true) { this.n = n; this.ovl = ovl; this.P = new Float32Array(n * 3).fill(-999); this.C = new Float32Array(n * 3); this.A = new Float32Array(n).fill(1.571);
    const g = this.g = new THREE.BufferGeometry(), at = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(a, s).setUsage(THREE.DynamicDrawUsage)); at('position', this.P, 3); at('color', this.C, 3); at('ang', this.A, 1);
    this.m = new THREE.ShaderMaterial({ name: 'wristbands', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uH: { value: 800 }, uK: { value: 1 } },
      vertexShader: `attribute vec3 color;attribute float ang;varying vec3 vC;varying vec2 vF;varying float vS;uniform float uH,uK;void main(){vC=color;vF=vec2(cos(ang),sin(ang));vec4 v=modelViewMatrix*vec4(position,1.0);v.z+=0.12;gl_Position=projectionMatrix*v;
        float l=max(color.r,max(color.g,color.b));vS=clamp(uH*0.24*projectionMatrix[1][1]/max(-v.z,0.4),4.5,120.0);gl_PointSize=l<0.02||position.y<-90.0?0.0:vS/uK;/* (2026-12-26, the owner: "theres a weird bug where miko has the lights of the wristbands around her": toOvl() enlarges a point by the screen over the scene's picture, and this size is the screen's already: in dog vision every strap came out several times too big, a row of lit blocks round her) */}`,
      fragmentShader: `varying vec3 vC;varying vec2 vF;varying float vS;void main(){vec2 p=vec2(gl_PointCoord.x*2.0-1.0,1.0-gl_PointCoord.y*2.0);float r=length(p);if(r>1.0)discard;
        vec2 q=abs(vec2(dot(p,vF),dot(p,vec2(-vF.y,vF.x)))),h=vec2(max(0.092,1.3/vS),max(0.285,1.3/vS));/* along the arm, across it */
        float d=length(max(q-h+0.05,0.0))-0.05,aa=2.4/vS,strap=1.0-smoothstep(-aa*0.5,aa,d),halo=pow(1.0-r,3.0);
        gl_FragColor=vec4(vC*(strap*1.55+halo*0.26)+vec3(strap*0.22*max(vC.r,max(vC.g,vC.b))),1.0);}` });
    const p = this.pts = new THREE.Points(g, this.m); p.name = name; p.frustumCulled = false; p.renderOrder = 8; p.userData = { noTiny: true, noOcc: true, noSun: true }; p.raycast = () => {}; p.visible = false; scene.add(p); if (ovl) toOvl(p); }
  off(i) { this.P[i * 3 + 1] = -999; }
  /* the wrist of a drawn body (people.js Body): k 0 the right, 1 the left. false: hidden behind the body, or not drawn */
  wrist(i, b, k) { if (b._hid && performance.now() - b._hid < 200) { this.off(i); return true; }/* (left out of the picture this moment: their light too) */ if (!flatWrist(b, k, _v, W) || !W.vis) { this.off(i); return false; } this.at(i, _v.x, _v.y, _v.z, W.ang); return true; }
  at(i, x, y, z, a = 1.571) { const o = i * 3; this.P[o] = x; this.P[o + 1] = y; this.P[o + 2] = z; this.A[i] = a; }
  lit(i, r, g, b) { const o = i * 3; this.C[o] = r; this.C[o + 1] = g; this.C[o + 2] = b; }
  flush() { this.m.uniforms.uH.value = (renderer.getDrawingBufferSize(_sz).y || 800) / 2; this.m.uniforms.uK.value = this.ovl ? Math.max(0.05, OVU.res.value.y * OVU.sp.value.y) : 1; const a = this.g.attributes; a.position.needsUpdate = a.color.needsUpdate = a.ang.needsUpdate = true; }
}
