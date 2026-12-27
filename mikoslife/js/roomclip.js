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
/* (2026-12-27) and whatever else must stay white in the two-ink looks: each fn(renderer,camera) lays itself into that mask (ribbon.js) */
export const MASKX=[];
const V=()=>Array.from({length:RMAX},()=>new THREE.Vector4());
/* uRmA: the middle of the front x z and the way it looks x z; uRmB: half its width, the glass from y to y, how deep the room is; uRmC: the room's light (rgb), half the room's width */
export const RMU={uRmOn:{value:0},uRmA:{value:V()},uRmB:{value:V()},uRmC:{value:V()},uRmD:{value:V()}};/* uRmD (2026-12-27, corner shops): is there glass in the wall to its right, to its left, and that glass from y to y */
export const RMGL={pars:`uniform float uRmOn;uniform vec4 uRmA[${RMAX}],uRmB[${RMAX}],uRmC[${RMAX}],uRmD[${RMAX}];
  /* does the eye see this point of room i through its front? */
  bool rmSeen(vec3 p,int i){vec4 A=uRmA[i],B=uRmB[i];if(B.x<=0.0)return false;vec2 d=p.xz-A.xy;vec2 t=vec2(A.w,-A.z),e=cameraPosition.xz-A.xy;float f=dot(d,A.zw),u=dot(d,t),W=uRmC[i].w,c=dot(e,A.zw);if(f>0.02||f<-B.w-0.1||abs(u)>W+0.05)return false;
    if(c>=0.0){vec3 h=cameraPosition+(p-cameraPosition)*(c/max(c-f,1e-4));if(abs(dot(h.xz-A.xy,t))<B.x&&h.y>B.y&&h.y<B.z)return true;}
    /* or through the glass round the corner */vec4 D=uRmD[i];float cu=dot(e,t),k=cu>0.0?1.0:-1.0,a=cu*k-W;if((k>0.0?D.x:D.y)<0.5||a<0.0)return false;vec3 g=cameraPosition+(p-cameraPosition)*(a/max(a-u*k+W,1e-4));float q=dot(g.xz-A.xy,A.zw);return q<0.1&&q>-B.w-0.1&&g.y>D.z&&g.y<D.w;}
  vec3 rmLight(vec3 p){for(int i=0;i<${RMAX};i++)if(rmSeen(p,i))return uRmC[i].rgb;return vec3(-1.0);}\n`,
  flat:`#include <emissivemap_fragment>
  if(uRmOn>0.5){vec3 q=rmLight(vFair);if(q.x<0.0)discard;totalEmissiveRadiance+=diffuseColor.rgb*q;}`};
