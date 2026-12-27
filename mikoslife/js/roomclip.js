// What is seen of a shop's room is only what the eye sees through that shop's own front (rooms.js). Shared by the rooms' own shader and by the
// town's drawn people (chars2d.js), who stand in the rooms too. uRmOn 0: nothing here does anything.
import * as THREE from 'three';
export const RMAX=14;/* (2026-12-26, the owner: "i dont see the interior shops anymore": nine left the shops down the street empty) */
/* fronts made by hand elsewhere (events.js): {name,room,panes:[[x,y,z,ry,w,h,door]],art} */
export const ROOMX=[];
/* (2026-12-25) an open street door asks here for the real room behind it: society.js calls fn(unit), rooms.js answers */
export const ROOMDOOR={fn:null,off:null};
/* (2026-12-25, the owner: "the interiors should have white characters in the nuit claire filter and the other filters that contain white npcs") core.js, filling its
   mask of who is where, asks here for the people in the rooms: rooms.js lays them on the panes they are seen through */
export const RMASK={fn:null};
const V=()=>Array.from({length:RMAX},()=>new THREE.Vector4());
/* uRmA: the middle of the front x z and the way it looks x z; uRmB: half its width, the glass from y to y, how deep the room is; uRmC: the room's light (rgb), half the room's width */
export const RMU={uRmOn:{value:0},uRmA:{value:V()},uRmB:{value:V()},uRmC:{value:V()}};
export const RMGL={pars:`uniform float uRmOn;uniform vec4 uRmA[${RMAX}],uRmB[${RMAX}],uRmC[${RMAX}];
  /* does the eye see this point of room i through its front? */
  bool rmSeen(vec3 p,int i){vec4 A=uRmA[i],B=uRmB[i];if(B.x<=0.0)return false;vec2 d=p.xz-A.xy;float f=dot(d,A.zw),c=dot(cameraPosition.xz-A.xy,A.zw);if(f>0.02||f<-B.w-0.1||c<0.0)return false;
    float s=c/max(c-f,1e-4);vec3 h=cameraPosition+(p-cameraPosition)*s;float u=dot(h.xz-A.xy,vec2(A.w,-A.z));return abs(u)<B.x&&h.y>B.y&&h.y<B.z&&abs(dot(d,vec2(A.w,-A.z)))<uRmC[i].w+0.05;}
  vec3 rmLight(vec3 p){for(int i=0;i<${RMAX};i++)if(rmSeen(p,i))return uRmC[i].rgb;return vec3(-1.0);}\n`,
  flat:`#include <emissivemap_fragment>
  if(uRmOn>0.5){vec3 q=rmLight(vFair);if(q.x<0.0)discard;totalEmissiveRadiance+=diffuseColor.rgb*q;}`};
