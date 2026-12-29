// ============================================================================
//  MIKO - bushes all along the railway (2026-12-28, the owner: "lets add bushes all along the train track until it meets with the train bridge
//  next to bota bota").
//
//  Both sides of the Old Port line, from the Clock Tower end to the foot of the train bridge by Bota Bota, wherever there is lawn for them:
//  clear of the rails and of a passing train, of every path, crossing, fence, lamp and tree. Planted in runs of a kind, sizes a little apart,
//  so it reads as one long planting. Two shapes of some 400 triangles (bushkit.js d, e), drawn with the other props: one draw a kind, only what
//  is near and in view, green or bare or under snow with the rest of the shrubs. ?trackbushes=0 leaves them out.
// ============================================================================
export const TBUSH={n:0,skip:{},P:[]};if(typeof window!=='undefined')window.__trackBushes=TBUSH;
const hyp=Math.hypot;
export function trackBushes({TRAINLINES,XINGS,place,maskAt,M,surfaceAt,pathGap,inPaths,solidAt,laneHit,terrainAt,near,wallGap=()=>99}){if(/[?&]trackbushes=0\b/.test(location.search))return;
  let sd=20281228;const R=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296;};const S=TBUSH.skip,no=k=>{S[k]=(S[k]||0)+1;return false;};
  const SEG=[];for(const T of TRAINLINES)if(!T.viaduct)for(let i=0;i+1<T.P.length;i++){const a=T.P[i],b=T.P[i+1];if(inPaths(a[0],a[1])||inPaths(b[0],b[1])||inPaths(a[0]+25,a[1]))SEG.push([a[0],a[1],b[0],b[1]]);}
  const ALL=[];for(const T of TRAINLINES)for(let i=0;i+1<T.P.length;i++){const a=T.P[i],b=T.P[i+1];if(a[1]>-900&&a[1]<700&&a[0]>150&&a[0]<800)ALL.push([a[0],a[1],b[0],b[1]]);}
  const rail=(x,z)=>{let d=1e9;for(const [ax,az,bx,bz] of ALL){if(Math.min(ax,bx)-9>x||Math.max(ax,bx)+9<x||Math.min(az,bz)-9>z||Math.max(az,bz)+9<z)continue;const dx=bx-ax,dz=bz-az,u=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));d=Math.min(d,hyp(x-ax-dx*u,z-az-dz*u));}return d;};
  const put=[],taken=(x,z,r)=>put.some(p=>Math.abs(p[0]-x)<r&&Math.abs(p[1]-z)<r&&hyp(p[0]-x,p[1]-z)<r);
  const ok=(x,z,r)=>{const d=rail(x,z);if(d<2.75+r)return no('rail');
    for(const [a,b] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]]){if(maskAt(x+a,z+b)!==M.PARK)return no('floor');}
    if(surfaceAt(x,z)!=='grass'&&surfaceAt(x,z)!=='soil')return no('ground');if(pathGap(x,z)<r+0.3)return no('path');
    for(const q of XINGS)if(hyp(q.x-x,q.z-z)<(q.w||3)/2+5.5+(q.veh?3:0))return no('crossing');
    if(laneHit(x,z,0.8,0.5))return no('street');if(wallGap(x,z)<1.9)return no('wall');if(Math.abs(terrainAt(x+r,z)-terrainAt(x-r,z))>0.7||Math.abs(terrainAt(x,z+r)-terrainAt(x,z-r))>0.7)return no('slope');
    const y=terrainAt(x,z);if(solidAt(x,z,y+0.3,r*0.7)||solidAt(x,z,y+0.8,r*0.5))return no('thing');if(near(x,z))return no('tree');if(taken(x,z,r*1.5))return no('bush');return true;};
  for(const [ax,az,bx,bz] of SEG){const L=hyp(bx-ax,bz-az);if(L<0.2)continue;const tx=(bx-ax)/L,tz=(bz-az)/L;if(az>556||bz>556)continue;/* (from there the line is on its bridge) */
    for(const sd2 of [-1,1])for(let u=R()*0.6;u<L;u+=0.55){const run=Math.abs(Math.floor((az+tz*u)/17))+(sd2>0?1000:0),big=((run*7919)%13)/13;
        for(const [o,k] of [[3.6+R()*0.35,1],[4.6+R()*0.3,1],[3.35,0.72]]){const s=(0.92+big*0.22+R()*0.3)*k,r=s*0.62,x=ax+tx*u-tz*sd2*o,z=az+tz*u+tx*sd2*o;if(!ok(x,z,r))continue;
          if(place(((run*31)%5)<3?'bush_rail_d':'bush_rail_e',x,-0.04,z,R()*6.283,s)!==false){put.push([x,z,s]);}else no('place');break;}}}
  TBUSH.n=put.length;TBUSH.P=put;console.info('[rail] bushes along the track:',put.length,JSON.stringify(S));}
