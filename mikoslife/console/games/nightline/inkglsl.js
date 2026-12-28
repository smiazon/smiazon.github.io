// NIGHTLINE: the few lines of shader the drawn night needs everywhere. See ink.js.
import { Vector4 } from 'three';

/** shared by the road, the land and the last pass. uInk: middle of the moon in pixels, its radius, and which drawing of its edge */
export const inkU = { uInk: { value: new Vector4(0, 0, -1, 0) } };
export const INK_GLSL = /* glsl */`
  uniform vec4 uInk;
  /* below zero is drawn. A negative w turns it inside out */ float inkEdge(vec2 f){ vec2 q = f - uInk.xy; float a = atan(q.y, q.x), l = length(q), w = abs(uInk.w), e = l - uInk.z * (1.0 + 0.022 * sin(a * 5.0 + w) + 0.014 * sin(a * 11.0 - w * 2.0)); return uInk.w < 0.0 ? -e : e; }
`;
/** what the road and the land print. The last pass turns these into the inks of the place: a level for the four darks, a red for the road */
export const INK_ROAD = 'vec3(0.62, 0.012, 0.1)', INK_L = ['vec3(0.004)', 'vec3(0.04)', 'vec3(0.13)', 'vec3(0.36)', 'vec3(0.95)'];

