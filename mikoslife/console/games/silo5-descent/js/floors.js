// SILO 5: ten floors. Each one is a different part of the building, a different job to do, and a different person who never left.
import { V, rand, clamp } from './core.js';
import { N, CELL, g, cc, inside, edge, setEdge, canGo, reach } from './grid.js';
import { mat } from './level.js';
import { extend } from './fixtures.js';
const R=n=>Math.floor(rand(n)),pick=a=>a[R(a.length)],D4=[[1,0],[-1,0],[0,1],[0,-1]];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=R(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
/* ---------- plans made by chance ---------- */
/** Rooms and corridors by chance: every cell can be reached, some walls are missing so there is always a way round. */
function maze(x0,z0,x1,z1,{loops=.2,door=.18,hole=.12,skip=()=>false}={}){const ok=(i,j)=>i>=x0&&j>=z0&&i<x1&&j<z1&&g.inn[i][j]&&!g.blk[i][j]&&!skip(i,j),seen=new Set();
  for(let i=x0;i<x1;i++)for(let j=z0;j<z1;j++){if(i+1<x1&&g.inn[i][j]&&g.inn[i+1][j])setEdge(i,j,1,0,1);if(j+1<z1&&g.inn[i][j]&&g.inn[i][j+1])setEdge(i,j,0,1,1)}
  const kind=()=>{const r=rand();return r<door?4:r<door+hole?6:0};let s=null;for(let i=x0;i<x1&&!s;i++)for(let j=z0;j<z1&&!s;j++)if(ok(i,j))s=[i,j];const st=[s];seen.add(s.join());
  while(st.length){const [i,j]=st[st.length-1],n=D4.filter(([a,b])=>ok(i+a,j+b)&&!seen.has([i+a,j+b].join()));if(!n.length){st.pop();continue}const [a,b]=pick(n);setEdge(i,j,a,b,kind());seen.add([i+a,j+b].join());st.push([i+a,j+b])}
  for(let i=x0;i<x1;i++)for(let j=z0;j<z1;j++)for(const [a,b] of [[1,0],[0,1]])if(ok(i,j)&&ok(i+a,j+b)&&edge(i,j,a,b)===1&&rand()<loops)setEdge(i,j,a,b,kind())}
const clearRoom=(x0,z0,x1,z1)=>{for(let i=x0;i<x1;i++)for(let j=z0;j<z1;j++){if(i+1<x1)setEdge(i,j,1,0,0);if(j+1<z1)setEdge(i,j,0,1,0)}};
/** Windows along one side of the building, with a few bays bricked up. */
const windows=(side,cells,kind=2)=>{for(const k of cells)side==='n'?setEdge(k,0,0,-1,kind):side==='s'?setEdge(k,N-1,0,1,kind):side==='e'?setEdge(N-1,k,1,0,kind):setEdge(0,k,-1,0,kind)};
const span=(a,b,not=[])=>Array.from({length:b-a},(_,i)=>a+i).filter(i=>!not.includes(i));
/** The stair cell and the gate in front of it. a,b point from the gate into the stairs. */
function stairs(b,i,j,a,c){for(const [u,v] of D4)setEdge(i,j,u,v,1);setEdge(i,j,-a,-c,5);b.L.exit={i,j,a,b:c}}
const taken=new Set();
/** A free piece of wall, at least so many steps from somewhere. */
function spot(from,min,max=99,not=[],fit=()=>true){const d=reach(from),o=[];for(let i=0;i<N;i++)for(let j=0;j<N;j++)if(d(i,j)>=min&&d(i,j)<=max&&!not.some(q=>Math.abs(q[0]-i)+Math.abs(q[1]-j)<4))for(const [a,b] of D4)if(edge(i,j,a,b)===1&&!taken.has([i,j].join())&&fit(i,j,a,b))o.push([i,j,a,b]);
  if(!o.length)return max<99?spot(from,min,99,not,fit):min>2?spot(from,min-2,max,not,fit):not.length?spot(from,1,99,[],fit):null;const s=pick(o);taken.add([s[0],s[1]].join());return s}
/** A free place on the open floor, so many steps from somewhere. make(i,j) gives a box to try, and what it wants free. */
function floorSpot(b,from,min,make,o){const d=reach(from);for(let t=0;t<400;t++){const i=R(N),j=R(N);if(d(i,j)<min||d(i,j)>90||taken.has([i,j].join()))continue;const m=make(i,j);if(!b.fits(m.q,m.f,o))continue;taken.add([i,j].join());b.keep(m.q,m.f);return m}return null}
const hides=(b,from,n)=>{for(let k=0;k<n;k++){const s=spot(from,3,99,[],(...w)=>b.fitsWall('hide',...w));if(s)b.hide(...s)}};

const W0=['wall'],F0=['floor'],C0=['ceil'];
export const FLOORS={
10:{who:['jaw'],name:'HEAD HOUSE',title:'The Hanging Jaw',task:'The stair gate has no power. Find a fuse.',h:3.2,up:62,mats:{wall:W0,floor:F0,ceil:C0},haze:1.1,sky:.055,moon:1.5,red:3.2,surface:'concrete',room:'corridor',
  win:{sill:.72,head:2.72,nx:4,ny:4,gone:.5,shard:.74},props:{door:.05,chair:.06,lock:.05,ext:.04,chart:.04,sign:.05,mask:9},
  note:['LOG, HEAD HOUSE, NIGHT SHIFT','Kill your lamp when he is in the corridor. He never had good eyes. It is the light he comes to.\n\nStay off the windows when the sign comes on.','R. Thibodeau, foreman'],
  plan(b){b.cells(0,0,13,13);windows('n',span(0,13,[4,8]));windows('e',span(0,13,[5,9]));windows('s',[2,3,8,9]);windows('w',[4,5]);const out=(i,j)=>i===0&&j===12;maze(0,0,13,13,{loops:.24,skip:out});clearRoom(10,0,13,3);clearRoom(5,5,8,7);stairs(b,0,12,-1,0);b.shell();
    b.start(12,1,0);setEdge(1,12,0,1,1);b.block(27.4,.55,29.6,1.5,.78,mat('wood'));taken.add('1,12');b.fix('fusebox',1,12,0,1,{label:'fuse box',need:'fuse',hold:1.2,opens:1});b.itemAt('fuse',[12,1],9);
    b.coatAt([12,1],3,7);hides(b,[12,1],4);b.lampAt([[11,4],[6,6],[2,9],[8,10]]);b.note([12,1],4);b.barrels([12,1],1);b.hot(28.5,1,.3)}},
9:{who:['clock'],name:'SCALE FLOOR',title:"The Five O'Clock Man",task:'Two breakers feed the gate. Throw them both.',h:3.9,up:56,mats:{wall:['conc',0xd8d4c8],floor:F0,ceil:C0,col:0xcfcabd},haze:.9,sky:.05,moon:1.4,red:2.6,surface:'concrete',room:'hall',
  win:{sill:1.05,head:3.05,nx:5,ny:4,gone:.4,shard:.62},props:{door:.03,chair:.05,lock:.03,ext:.03,sign:.04,mask:6},paper:70,
  note:['TAPED TO THE SCALE','He strikes five. Always five. On the fifth he knows where you are standing.\n\nSo do not be standing there on the sixth.','M. Lachance, weighman'],
  plan(b){b.cells(0,0,13,13);windows('n',span(0,13,[0,6,12]));windows('e',span(1,12,[6]));windows('w',span(2,11,[6]));windows('s',span(3,11,[6]));
    for(const x of [1,5,9])for(const z of [2,6,10]){if(x===5&&z===6)continue;const X=(x+.16)*CELL,Z=(z+.16)*CELL,X1=(x+2-.16)*CELL,Z1=(z+2-.16)*CELL-(z===10?CELL*.6:0),cells=z===10?[[x,z],[x+1,z]]:[[x,z],[x+1,z],[x,z+1],[x+1,z+1]];b.block(X,Z,X1,Z1,3.35,b.plate,{cells});for(let k=0;k<3;k++)b.pipe(X+1+k*1.2,3.3,Z+1,X+1+k*1.2,3.9,Z+1,.14);b.text(x,z,0,-1,0,1,.1,'')}
    b.room(5,6,8,8,{doors:[[5,7,-1,0,4],[7,6,1,0,4],[6,6,0,-1,4]]});setEdge(5,6,0,-1,2);setEdge(7,7,0,1,2);
    stairs(b,12,12,0,1);b.shell();b.start(0,0,-Math.PI/2);taken.add('12,11');b.fix('breaker',0,12,-1,0,{label:'breaker',hold:.9,part:1});taken.add('0,12');b.fix('breaker',12,1,0,-1,{label:'breaker',hold:.9,part:1});taken.add('12,1');
    hides(b,[0,0],4);b.lampAt([[4,4],[8,4],[4,8],[8,8],[6,7]],1);b.note([0,0],3);b.clock(6,6);b.barrels([0,0],1)}},
8:{who:['pilgrim'],name:'CONVEYOR GALLERY',title:'The Pilgrim',task:'The gate hangs on three winches. Wind them up.',h:3.4,up:48,mats:{wall:['corr',0xbdb8ac],floor:['plate',0x9c958a],ceil:['corr',0x8f8a80],col:0xffffff},haze:1.2,sky:.06,moon:1.9,red:2.6,surface:'metal',room:'gallery',loud:1.15,
  win:{sill:.95,head:2.65,nx:4,ny:3,gone:.6,shard:.8},props:{ext:.04,sign:.05,chair:.03,mask:5},paper:26,
  note:['SCRATCHED INTO THE BELT GUARD','HE DOES NOT RUN\nHE DOES NOT STOP\n\nthe gallery goes all the way round.\nso can you.','no name'],
  plan(b){for(let i=0;i<13;i++)for(let j=0;j<13;j++)if(i<3||j<3||i>9||j>9||j===6)b.cells(i,j,i+1,j+1);
    windows('n',span(0,13,[6]));windows('e',span(0,13,[6]));windows('w',span(1,12,[6]));windows('s',span(0,12,[6]));for(let k=3;k<10;k++){if(k!==6){if(k%2)setEdge(k,2,0,1,2);if(k%2)setEdge(k,10,0,-1,2);if(k%2===0){setEdge(2,k,1,0,2);setEdge(10,k,-1,0,2)}}if(k%3){setEdge(k,6,0,-1,2);setEdge(k,6,0,1,2)}}
    for(const [a,c] of [[1.35,0],[11.35,0]])for(const z0 of [2.7,7.6])b.block(a*CELL-.45,z0*CELL,a*CELL+.45,(z0+2.9)*CELL,.92,b.plate);b.conveyor(3.3*CELL,1.35*CELL,9.7*CELL);b.conveyor(3.3*CELL,11.35*CELL,9.7*CELL);
    for(const [i,j] of [[0,3],[2,8],[10,4],[12,9]])b.col((i+.5)*CELL+(i%2?.9:-.9)*0+(i<6?-.95:.95),(j+.5)*CELL,.2,3.4,b.plate);
    stairs(b,12,12,1,0);b.shell();b.start(0,0,-Math.PI/2);taken.add('11,12');for(const [i,j,a,c] of [[6,0,0,-1],[12,6,1,0],[0,6,-1,0]]){taken.add([i,j].join());b.fix('winch',i,j,a,c,{label:'winch',hold:4.2,part:1,loud:9,keep:true})}
    hides(b,[0,0],1);b.lampAt([[3,1],[10,1],[11,8],[4,11]]);b.note([0,0],3);b.barrels([0,0],1)}},
7:{who:['veil'],name:'BIN TOPS',title:'The Veiled Man',task:'The gate is chained. Someone had the key. Mind the floor.',h:3.05,up:44,mats:{wall:['conc',0xc9c4b6],floor:['conc',0x8d887c],ceil:C0,col:0xc9c4b6},haze:1.3,sky:.04,moon:1.3,red:2.2,surface:'concrete',room:'hall',
  win:{sill:1.1,head:2.6,nx:4,ny:3,gone:.45,shard:.6},props:{door:.03,chair:.04,ext:.04,sign:.07,mask:7},paper:36,
  note:['PAGE TORN FROM A PRAYER BOOK','He cannot see through the cloth. He listens through it.\n\nThrow something down a bin. He will go and stand beside it until he forgets.','for whoever is next'],
  plan(b){b.cells(0,0,13,13);windows('n',span(0,13,[3,9]));windows('w',span(0,12,[4]));windows('e',span(1,13,[7]));b.room(4,5,7,8,{doors:[[4,6,-1,0,4],[6,7,1,0,4]]});b.room(9,9,13,13,{doors:[[9,10,-1,0,6],[11,9,0,-1,4]]});b.line(0,9,4,9);setEdge(1,9,0,-1,4);b.line(8,0,8,4);setEdge(8,1,-1,0,6);
    for(let i=2;i<12;i+=2)for(let j=2;j<12;j+=2){if((i===5||i===6)&&(j===6)||(i===10||i===12)&&(j===10||j===12)||i===4&&j===6||rand()<.1)continue;if(edge(i,j,-1,0)||edge(i,j,0,-1)||edge(i-1,j-1,1,0)||edge(i-1,j-1,0,1))continue;b.hole(i,j,.86);b.bin(i,j)}
    stairs(b,12,12,0,1);b.shell();b.start(0,0,-Math.PI/2);taken.add('12,11');b.fix('padlock',12,11,1,0,{label:'padlock',need:'key',hold:1.4,opens:1});b.itemIn('key',...(rand()<.5?[1,11]:[5,6]));taken.add('1,11');
    hides(b,[0,0],2);b.lampAt([[2,3],[10,4],[5,6],[2,11],[10,10]]);b.note([0,0],2);b.barrels([0,0],1);b.bolts([0,0],3)}},
6:{who:['miller'],name:'DUST HOUSE',title:'The Miller',task:'The gate is buried. Open both dust valves.',h:3.5,up:36,mats:{wall:['conc',0xd6c7a4],floor:['grain'],ceil:['conc',0xb8a988],col:0xd6c7a4},alb:{wall:[.23,.2,.14],low:[.2,.17,.11],floor:[.2,.15,.08],ceil:[.17,.15,.1]},haze:2.7,sky:.05,moon:1.3,red:2.4,surface:'grain',room:'dead',
  win:{sill:1.2,head:2.9,nx:4,ny:3,gone:.35,shard:.5},props:{door:.03,ext:.03,sign:.06,mask:6},paper:14,
  note:['CHALK ON A DUST COLLECTOR','Hold the light on him and he falls apart.\n\nHe is only grain. But so is every pile in this place, and he will get up from the one beside you.','G. P.'],
  plan(b){b.cells(0,0,13,13);windows('n',span(1,12,[5,6]));windows('w',[2,3,8,9]);windows('s',[4,5,9]);const out=(i,j)=>i===12&&j===0;maze(0,0,13,13,{loops:.42,door:.05,hole:.26,skip:out});clearRoom(4,4,9,9);clearRoom(0,9,3,12);clearRoom(9,2,12,4);stairs(b,12,0,1,0);b.shell();
    b.start(0,12,0);setEdge(11,0,0,-1,1);taken.add('11,0');for(const [x,z] of [[5.1,5.2],[7.9,5.2],[5.1,7.8],[7.9,7.8]]){b.tank(x*CELL,z*CELL,.75,1.5,3.5);b.cone(x*CELL,z*CELL,.75,.75,1.5);g.solids.push([x*CELL-.35,z*CELL-.35,x*CELL+.35,z*CELL+.35]);b.keep([x*CELL-.78,z*CELL-.78,x*CELL+.78,z*CELL+.78])}
    const V_=(...w)=>b.fitsWall('valve',...w),v1=spot([0,12],7,99,[],V_);b.fix('valve',...v1,{label:'dust valve',hold:3,part:1,loud:8});const v2=spot([0,12],9,99,[v1],V_);b.fix('valve',...v2,{label:'dust valve',hold:3,part:1,loud:8});
    hides(b,[0,12],2);b.note([0,12],3);b.barrels([0,12],1);b.lampAt([[6,6],[1,10],[10,3],[3,2]]);b.piles([0,12],2,13,.8,1.15,.38,.6)}},
5:{who:['weeper'],name:'INSIDE THE BINS',title:'The Weeper',task:'Three chains hold the slide gate. Pull them.',h:24,giH:6,up:2,bare:true,mats:{wall:['conc',0xbdb7a8],floor:['grain',0xb9b0a0],ceil:['conc',0x8a857a],col:0xbdb7a8},alb:{wall:[.17,.165,.145],low:[.13,.12,.1],floor:[.15,.12,.075],ceil:[.05,.05,.045]},haze:1.5,sky:.02,moon:5.2,red:0,sealed:true,surface:'grain',room:'bin',noPipes:true,
  props:{},paper:0,note:['WRITTEN IN LIPSTICK ON THE CONCRETE','she only cries when she thinks she is alone\n\nwhen it goes quiet DO NOT MOVE','third bin, bottom'],
  plan(b){const doors=[];const id=(x,z)=>x*4+z,par=Array.from({length:16},(_,i)=>i),find=i=>par[i]===i?i:find(par[i]),E=[];for(let x=0;x<4;x++)for(let z=0;z<4;z++){if(x<3)E.push([x,z,1,0]);if(z<3)E.push([x,z,0,1])}
    for(const [x,z,a,c] of shuffle(E)){const p=find(id(x,z)),q=find(id(x+a,z+c));if(p!==q){par[p]=q;doors.push([x,z,a,c])}else if(rand()<.42)doors.push([x,z,a,c])}
    b.bins(doors);const end=[3,3];b.L.exitBin=end;for(const [u,v] of D4)setEdge(12,10,u,v,1);b.cells(12,10,13,11,{h:3});setEdge(12,10,-1,0,5);b.L.exit={i:12,j:10,a:1,b:0};b.binDoor(3,3,1,0);
    b.start(1,1,-Math.PI/2);const ch=shuffle([[0,3],[1,2],[2,0],[3,1],[2,3],[3,0]]).slice(0,3);for(const [x,z] of ch){b.chainPull(x*3+1.5,z*3+1.5)}
    b.binNote([1,1]);b.barrelAt(4.1*CELL,1.2*CELL);b.keep([4.1*CELL-.35,1.2*CELL-.35,4.1*CELL+.35,1.2*CELL+.35]);for(let k=0,t=0;k<4&&t<60;t++){const x=R(4),z=R(4),X=(x*3+1.5)*CELL+rand(-1.6,1.6),Z=(z*3+1.5)*CELL+rand(-1.6,1.6),r=rand(1,1.6),h=r*.8,q=[X-h,Z-h,X+h,Z+h];if(!(x+z)||!b.fits(q,null,{heap:true}))continue;b.keep(q);b.pile(X,Z,r,rand(.5,.8));k++}b.lampAt([[4,4],[10,10],[1,7]])}},
4:{who:['still'],name:'WEIGH OFFICES',title:'The Still Man',task:'The clerk locked the gate. His key is in one of these desks.',h:2.85,up:14,mats:{wall:['wall',0xd9d2c0],floor:F0,ceil:C0},haze:.8,sky:.035,moon:1,red:1.5,surface:'wood',room:'office',
  win:{sill:.95,head:2.35,nx:3,ny:3,gone:.3,shard:.45},props:{door:.06,chair:.12,lock:.06,ext:.04,chart:0,sign:.03,mask:3},paper:170,
  note:['MEMO, WEIGH OFFICE','To all staff. The new man does not blink because he does not need to. Kindly keep your eyes on him. The longer you look, the longer he waits when you turn away.\n\nReport any lamp that is out.','the clerk'],
  plan(b){b.cells(0,0,13,13);windows('n',[1,2,5,6,9,10]);windows('w',[2,3,7,8]);windows('s',[3,4,8,9]);windows('e',[8,9]);const out=(i,j)=>i===6&&j===12;
    b.line(0,3,13,3);b.line(0,5,13,5);b.line(0,8,13,8);b.line(0,10,13,10);for(const z of [0,5,10])for(const x of [3,6,10])b.line(x,z,x,z+3);for(const z of [3])for(const x of []){b.line(x,z,x,z+2)}
    for(const [i,j,a,c] of [[1,2,0,1],[4,2,0,1],[8,2,0,1],[11,2,0,1],[1,5,0,-1],[4,5,0,-1],[8,5,0,-1],[11,5,0,-1],[1,7,0,1],[4,7,0,1],[8,7,0,1],[11,7,0,1],[1,10,0,-1],[4,10,0,-1],[8,10,0,-1],[11,10,0,-1]])setEdge(i,j,a,c,4);for(const [i,j] of [[2,1],[9,1],[5,6],[2,11],[9,11]])setEdge(i,j,1,0,4);for(const [i,j,a,c] of [[2,2,0,1],[7,2,0,1],[5,5,0,-1],[9,7,0,1],[3,7,0,1]])if(rand()<.7)setEdge(i,j,a,c,2);
    stairs(b,6,12,0,1);setEdge(6,11,0,1,5);b.shell();b.start(0,4,-Math.PI/2);taken.add('6,11');b.fix('lockbox',6,11,1,0,{label:'gate lock',need:'key',hold:1.4,opens:1});
    const rooms=shuffle([[1,1],[4,1],[8,1],[11,1],[1,6],[4,6],[8,6],[11,6],[1,11],[4,11],[8,11],[11,11]]).slice(0,7);const kk=2+R(5);rooms.forEach((r,k)=>b.desk(...r,k===kk));hides(b,[0,4],2);b.lampAt([[2,4],[6,4],[10,4],[2,9],[6,9],[10,9],[1,1],[8,6],[4,11],[11,6]],2);b.note([0,4],3);b.coatAt([0,4],4,9)}},
3:{who:['laugher','crier'],name:'HOPPER HALL',title:'The Brothers',task:'Open both chute valves. The gate is on the same line.',h:6.4,giH:5,up:6,mats:{wall:['conc',0xc2bdb0],floor:F0,ceil:['conc',0xa09a8e],col:0xc2bdb0},haze:1.2,sky:.03,moon:0,red:0,sealed:true,surface:'concrete',room:'hall',
  props:{door:.03,chair:.04,ext:.04,sign:.05,mask:6},paper:50,
  note:['ON THE BACK OF A PAY SLIP','They were one man before the accident. That is what the doctor said.\n\nWhen they find each other they forget about you, for a little while.\n\nWhen you cannot hear the laughing, he is close.','shift 3'],
  plan(b){b.cells(0,0,13,13);for(let i=1;i<13;i+=3)for(let j=1;j<13;j+=3){const n=127-((i-1)/3*4+(j-1)/3)*2;b.hopper(cc(i)+.0,cc(j),1.75,2.5,6.4,String(n))}
    for(let i=2;i<12;i+=3)for(let j=2;j<12;j+=3)b.col((i+1)*CELL-CELL*.5+0,(j+1)*CELL-CELL*.5,.4,6.4);
    b.line(0,6,3,6);b.line(5,3,5,5);b.line(8,8,8,11);b.line(9,5,13,5);b.line(3,9,6,9);setEdge(1,5,0,1,4);setEdge(10,5,0,-1,6);setEdge(4,9,0,-1,6);setEdge(8,9,-1,0,4);
    for(const [i,j] of [[4,7],[7,4],[10,10]]){b.block(cc(i)-1,cc(j)-.8,cc(i)+1,cc(j)+.8,1.95,b.plate,{});b.pipe(cc(i),1.9,cc(j),cc(i),6.4,cc(j),.16)}for(let k=0;k<4;k++)b.pipe(0,4.6+k*.18,3.2+k*8,33.8,4.6+k*.18,3.2+k*8,.09);
    stairs(b,0,12,-1,0);b.shell();b.start(12,0,Math.PI/2);taken.add('1,12');for(const [i,j,a,c] of [[12,12,1,0],[0,1,-1,0]]){taken.add([i,j].join());b.fix('valve',i,j,a,c,{label:'chute valve',hold:3,part:1,loud:8})}
    hides(b,[12,0],4);b.lampAt([[12,2],[6,6],[2,9],[9,11],[1,3]]);b.note([12,0],3);b.barrels([12,0],2)}},
2:{who:['source'],name:'TUNNELS',title:'The Source',task:'The stairwell is flooded. Open both sluices.',h:2.75,up:-4,wet:.42,water:.17,mats:{wall:['conc',0x9fa79c],floor:['conc',0x6f7468],ceil:['conc',0x8a9086],col:0x9fa79c},alb:{wall:[.13,.14,.125],low:[.06,.07,.06],floor:[.03,.035,.033],ceil:[.12,.125,.115]},haze:1.7,sky:0,moon:0,red:0,sealed:true,surface:'water',room:'tunnel',loud:1.2,
  props:{sign:.13,ext:.02,mask:8},paper:0,
  note:['DOSIMETER BADGE, BLACK ALL THE WAY THROUGH','He went back in to close it. That was in April.\n\nHe is not angry. He only wants somebody to sit with him. You cannot sit with him.\n\nListen to the counter. It knows where he is.','G. Paradis'],
  plan(b){for(let i=0;i<13;i++)for(let j=0;j<13;j++)if(i%3!==1||j%4===0||j%4===3&&0||i===0)b.cells(i,j,i+1,j+1);b.cells(0,0,13,1);b.cells(0,12,13,13);b.cells(12,0,13,13);const out=(i,j)=>i===12&&j===12;maze(0,0,13,13,{loops:.3,door:0,hole:.3,skip:out});stairs(b,12,12,0,1);b.shell();b.start(0,0,-Math.PI/2);taken.add('12,11');
    const V_=(...w)=>b.fitsWall('sluice',...w),v1=spot([0,0],8,99,[],V_);b.fix('sluice',...v1,{label:'sluice wheel',hold:3.4,part:1,loud:6});const v2=spot([0,0],10,99,[v1],V_);b.fix('sluice',...v2,{label:'sluice wheel',hold:3.4,part:1,loud:6});
    b.lampAt([[0,4],[6,0],[12,8],[6,12]],0,0x9fd8ff);b.note([0,0],3);b.barrels([0,0],6,true)}},
1:{who:['foreman'],name:'RAIL SHED',title:'The Foreman',task:'The big door has a hand crank. He will hear it.',h:8,giH:7,up:.5,mats:{wall:['corr',0xb0aa9d],floor:F0,ceil:['corr',0x6f6b63],col:0xb5b0a4},haze:1.3,sky:.05,moon:2,red:2.8,surface:'concrete',room:'shed',
  win:{sill:3.4,head:6.6,nx:5,ny:5,gone:.5,shard:.75},props:{ext:.04,sign:.05,chair:.03,mask:6},paper:40,
  note:['FOREMAN\'S BOOK, LAST PAGE','I count them out at the end of every shift. I walk where they walked. I have never lost a man.\n\nThe count is short. I will wait by the door.','R. Thibodeau'],
  plan(b){b.cells(0,0,13,13);windows('n',span(1,12,[4,8]));windows('e',[2,3,4,8,9,10]);windows('w',[6,7]);
    // boxcars on two dead tracks
    for(const [x,z0,l] of [[3.5,1.2,4.2],[3.5,7.4,4.4],[8.5,2.6,4.4],[8.5,8.6,3.2]]){const X=x*CELL,a=z0*CELL,c=(z0+l)*CELL;b.block(X-1.35,a,X+1.35,c,2.7,b.plate,{y:.95});for(const q of [.12,.88])for(const k of [-1,1])b.wheel(X+k*.75,a+(c-a)*q);b.block(X-1.2,a+.3,X+1.2,c-.3,.3,mat('rust'),{y:.68})}
    for(const x of [3.5,8.5])for(const k of [-.72,.72])b.block(x*CELL+k-.04,.3,x*CELL+k+.04,33.5,.09,mat('steel'),{free:true});
    for(const [i,j] of [[1,3],[1,9],[6,2],[6,6],[6,10],[11,4],[11,9]])b.col(cc(i),cc(j),.36,8);for(const z of [3,6,9])b.truss(z*CELL,6.9);
    b.bigDoor(5,12);b.shell();b.start(12,0,Math.PI);b.fix('crank',4,12,0,1,{label:'door crank',hold:13,big:true,loud:16,keep:true});taken.add('4,12');taken.add('5,12');taken.add('6,12');hides(b,[12,0],4);b.lampAt([[2,5],[6,8],[10,6]],1);b.note([12,0],3);b.barrels([12,0],2);b.bolts([12,0],3)}},
};
for(const k in FLOORS){const f=FLOORS[k],p=f.plan;f.n=+k;f.plan=b=>{taken.clear();extend(b,{spot,floorSpot});b.named();p(b)}}
