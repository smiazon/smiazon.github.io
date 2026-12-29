// ============================================================================
//  MIKO — people: the town's real people and animals (Quaternius rigs, CC0; a few Poly by Google statics, CC-BY).
//  Each model is baked once, after the world is up, into a vertex-animation texture: every clip's frames skinned on
//  the CPU and kept as positions in a half-float texture. A whole crowd of one model is then ONE instanced draw: each
//  instance picks its clip, frame and blend, and its clothes by role (skin, hair, top, layer, bottoms, shoes) from a
//  curated palette. No SkinnedMesh or mixer per person, and near and far are the same mesh, so nothing ever pops; the
//  far ones may draw a vertex-clustered index of the same vertices (same texture, a quarter of the triangles).
// ============================================================================
import {FAIRLIT,FAIRGL} from './carnlights.js';
import {THREE,scene,S,heapGate,FLATU} from './core.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {buildFlat,FKITS,F2,flatAlloc,flatPut,flatFree,flatTrack,flatFlush,flatRoots,LIFE_FALL,maskFresh,atLens} from './chars2d.js';
/* (2026-11-30: everyone is drawn flat, chars2d.js; ?people3d brings back the baked 3D bodies below) */
export const FLAT=!/[?&]people3d/.test(location.search);

const _m=new THREE.Matrix4(),_m2=new THREE.Matrix4(),_v=new THREE.Vector3(),_v2=new THREE.Vector3(),_q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_q3=new THREE.Quaternion(),_c=new THREE.Color();
export const PEOPLE={get ready(){return !!(this.kits.man&&this.kits.woman);},kits:{},t0:0,ms:0};/* (2026-12-24: it never turned true, so whoever waited for it, the fair's crowd, waited for ever) */
const VW=1024;/* the animation texture's width: a frame of N vertices fills N texels, rows wrap */

// ---------------------------------------------------------------- roles: which palette entry a material takes
/* 0 keeps the model's own colour; 1 skin 2 hair 3 top 4 layer (shirt, scarf, tie) 5 bottoms 6 shoes; 7 top in shadow, 8 hair in shadow, 9 brows, 10 bare hands (skin or gloves) */
const HUM_R={Skin:1,Hair:2,Shirt:3,Pants:5,Shoes:6,Socks:6,HairBase:8,Eyebrows:9};/* (9: soft brows, half skin) */
// arm poses laid over a clip, as directions in the model's space (it faces +z, its left is +x): [upper arm, forearm] per side,
// u = 0..1 through the clip. Shaped by eye so the hands land where the props go (cup at the waist, phone at the chest).
const n3=(x,y,z)=>new THREE.Vector3(x,y,z).normalize();
export const ARM={
  cup:u=>({R:[n3(-0.12,-1,0.22),n3(-0.25,0.35,1)]}),/* a paper cup carried at the waist, elbow bent */
  phone:u=>({R:[n3(-0.1,-1,0.3),n3(0.35,0.55,1)],L:[n3(0.1,-1,0.3),n3(-0.35,0.55,1)]}),/* both hands at the chest, looking down at a phone */
  umb:u=>({R:[n3(-0.2,-0.85,0.45),n3(0.05,0.9,0.45)]}),/* an umbrella held up, the hand at the chest (the shaft leans back from it so the canopy sits over the head: updateBodies) */
  leash:u=>({R:[n3(-0.15,-1,0.45),n3(-0.1,-0.7,1)]}),/* a dog's leash in hand, the arm a little forward */
  bag:u=>({R:[n3(-0.22,-1,-0.02),n3(-0.12,-1,0.12)]}),/* a tote on the shoulder: that arm hangs still, holding the strap */
  up:u=>{const w=Math.sin(u*Math.PI*2)*0.35;return {R:[n3(-0.35+w,1,0.25),n3(-0.1+w,1,0.05)],L:[n3(0.35+w,1,0.25),n3(0.1+w,1,0.05)]};},/* both hands up, swaying */
  pump:u=>{const k=Math.pow(Math.max(0,Math.cos(u*Math.PI*2)),3);return {R:[n3(-0.3,0.25+k*0.75,0.55),n3(-0.05,0.2+k*0.8,0.9-k*0.6)]};},/* a fist pump, on the beat */
  lift:u=>({R:[n3(-0.15,0.9,0.45),n3(-0.05,1,0.3)]}),/* a phone (or a lighter) held up */
  wave:u=>{const w=Math.sin(u*Math.PI*4)*0.45;return {R:[n3(-0.6,0.55,0.25),n3(-0.25+w,1,0.15)]};},/* a wave hello */
  phone1:u=>({R:[n3(-0.08,-1,0.28),n3(0.28,0.62,1)]}),/* one hand: the phone held up at the chest, read on the move */
  pockets:u=>({R:[n3(-0.17,-1,-0.1),n3(0.24,-1,0.42)],L:[n3(0.17,-1,-0.1),n3(-0.24,-1,0.42)]}),/* hands in the front pockets (at the hips, not met in front) */
  dance:u=>{const b=Math.sin(u*Math.PI*2);return {R:[n3(-0.32,-1,0.3+0.25*b),n3(-0.12,0.5+0.45*b,1)],L:[n3(0.32,-1,0.3-0.25*b),n3(0.12,0.5-0.45*b,1)]};},/* dancing: elbows bent, the forearms pumping in turn, one a beat */
  back:u=>({R:[n3(-0.22,-1,-0.5),n3(-0.18,-1,-0.4)],L:[n3(0.22,-1,-0.5),n3(0.18,-1,-0.4)]}),/* on the grass: leaning back on the hands */
  hang:u=>({R:[n3(-0.16,1,0.04),n3(-0.04,1,0)],L:[n3(0.16,1,0.04),n3(0.04,1,0)]}),/* hanging from a bar, arms straight up */
  present:u=>{const w=Math.sin(u*Math.PI*2)*0.12;return {R:[n3(-0.85,0.12+w,0.5),n3(-0.7,0.3+w,0.65)],L:[n3(0.12,-1,0.05),n3(0.1,-1,0.2)]};},/* the ringmaster: an arm swept out to the ring */
  dribble:u=>{const d=Math.sin(u*Math.PI*4);return {R:[n3(-0.22,-1,0.55),n3(-0.06,-0.55-0.4*d,1)]};},/* bouncing a ball at the side, twice a stride */
};
/* the stroll: every walk is baked from the clip's own gait with shorter steps (the legs re-solved to the new feet), arms hanging
   loose and swinging a little, the shoulders rolling against the hips: an unhurried, nonchalant walk instead of a march */
/* legs laid over a clip, the same way: [thigh, shin] per side; the feet keep the clip's own angle */
const LEGP={out:u=>({R:[n3(-0.07,0.28,1),n3(-0.02,-0.33,1)],L:[n3(0.07,0.28,1),n3(0.02,-0.33,1)]})};/* sitting on the grass: knees up a little, heels down */
const G={stride:0.8,lift:0.85,swing:0.3,roll:0.075};
/* the performers' hands: targets in metres from the pelvis (model space: +z ahead, +x the left), u = 0..1 through the clip */
const S2=u=>Math.sin(u*Math.PI*2),S4=u=>Math.sin(u*Math.PI*4),ST=u=>{const f=(u*2)%1;return f<0.35?1-2*Math.sin(f/0.35*Math.PI/2):-1+2*Math.sin((f-0.35)/0.65*Math.PI/2);};/* (a strum: a quick down stroke, a slower lift back up; twice a clip) */
export const IK={
  /* (2026-11-30: the guitars were slung at the crotch, the neck flat and the fretting arm hanging: now the soundhole at the belly, the
     neck up ~28° and out ahead a little, the fretting hand in front of the left shoulder; strums eased so the down stroke lands) */
  gtr:u=>({R:[-0.06,0.3+0.055*ST(u),0.29],L:[0.35,0.53+0.012*S2(u),0.36-0.01*S2(u)]}),/* strumming over the soundhole, fretting up the neck */
  gtrS:u=>({R:[-0.05,0.15+0.05*ST(u),0.3],L:[0.34,0.4+0.012*S2(u),0.4]}),/* the same, seated: the guitar's waist on the right thigh, the neck up to the left */
  bass:u=>({R:[-0.07,0.24+0.025*S4(u),0.29],L:[0.46,0.44,0.3+0.02*S2(u)]}),
  bassL:u=>({L:[0.07,0.24+0.025*S4(u),0.29],R:[-0.46,0.44,0.3+0.02*S2(u)]}),/* left-handed (the bass the other way round) */
  violin:u=>({L:[0.27,0.6,0.36],R:[-0.08-0.24*(0.5+0.5*S2(u)),0.53-0.06*(0.5+0.5*S2(u)),0.33-0.07*(0.5+0.5*S2(u))]}),/* the bow drawn across, the left hand up the neck */
  accordion:u=>({L:[0.27+0.07*S2(u),0.3,0.27],R:[-0.27-0.07*S2(u),0.3,0.27]}),/* the bellows breathing in and out between the hands */
  sax:u=>({L:[0.07,0.38+0.01*S4(u),0.24],R:[-0.03,0.13+0.01*S4(u+0.3),0.27]}),
  trumpet:u=>({L:[0.06,0.58,0.37],R:[-0.03,0.6+0.008*S4(u),0.34]}),
  ubass:u=>({L:[0.27,0.62+0.03*S2(u),0.3],R:[-0.08,0.08+0.04*S4(u),0.33]}),/* the upright bass: high on the neck, plucking low */
  piano:u=>({L:[0.2+0.06*S2(u),0.17+0.025*Math.max(0,S4(u)),0.42],R:[-0.18+0.07*S2(u+0.37),0.17+0.025*Math.max(0,S4(u+0.25)),0.43]}),
  drum:u=>{const l=Math.pow(Math.max(0,Math.cos(u*Math.PI*2)),5),r=Math.pow(Math.max(0,Math.cos(u*Math.PI*4+1.3)),5);return {L:[0.16,0.13+0.13*(1-l),0.42],R:[-0.22,0.25+0.12*(1-r),0.38]};},/* sticks: snare on the beat, the hi-hat twice as fast */
  djembe:u=>{const l=Math.pow(Math.max(0,Math.cos(u*Math.PI*2)),4),r=Math.pow(Math.max(0,Math.cos(u*Math.PI*2+Math.PI)),4);return {L:[0.09,0.08+0.11*(1-l),0.33],R:[-0.09,0.08+0.11*(1-r),0.33]};},
  paint:u=>({R:[-0.12+0.07*S2(u),0.5+0.06*S4(u+0.2),0.52],L:[0.27,0.16,0.22]}),/* dabbing at the canvas, the palette on the other arm */
  paintS:u=>({R:[-0.12+0.07*S2(u),0.45+0.06*S4(u+0.2),0.5],L:[0.27,0.13,0.22]}),/* (standing at a taller easel) */
  reins:u=>({L:[0.12,0.17+0.02*S2(u),0.38],R:[-0.12,0.17+0.02*S2(u+0.1),0.38]}),/* the coachman: reins in both hands, at the lap */
  juggle:u=>({L:[0.21,0.36+0.1*S4(u),0.33],R:[-0.21,0.36-0.1*S4(u),0.33]}),
  balloon:u=>({R:[-0.06,0.44+0.02*S2(u),0.2]}),/* the strings of a bunch of balloons in hand */
  dj:u=>({L:[0.24,0.2,0.4],R:[-0.28+0.04*S2(u),0.2-0.02*Math.max(0,S4(u)),0.42]}),
  book:u=>({L:[0.12,0.3,0.33],R:[-0.12,0.3,0.33]}),
  poi:u=>{const a=u*Math.PI*2;return {R:[-0.3+0.1*Math.cos(a),0.44+0.16*Math.sin(a),0.3],L:[0.3+0.1*Math.cos(a),0.44+0.16*Math.sin(a),0.3]};},/* fire poi: the hands circling in front, together the same way (events.js swings each poi out from its hand along that circle, so the two never meet) */
};
/* clip list: k, source clip, fps, and options (arms: directions over the clip, ik: hand targets, dur, gait, head: [pitch, yaw, roll]
   over u, at: a held moment of the source, mul: the source looped that many times) */
const C=(k,src,fps,o={})=>({k,src,fps,...o});
const LOOK=u=>[0.04,0.62*Math.sin(u*Math.PI*2)*Math.min(1,Math.sin(u*Math.PI)*3),0];/* looking round: left, then right, back */
const MOD=(pre,perf)=>[C('walk','Walk',30,{gait:1}),C('idle','Idle',7),C('clap','Clapping',24),C('run','Run',30),C('sit','Sitting',2,{at:0.4,dur:1}),/* (Sitting sits down: held once seated) */
  C('walkCup','Walk',30,{gait:1,arms:ARM.cup}),C('walkPhone','Walk',30,{gait:1,arms:ARM.phone1,head:()=>[0.38,0,0]}),C('walkUmb','Walk',30,{gait:1,arms:ARM.umb}),C('walkLeash','Walk',30,{gait:1,arms:ARM.leash}),C('walkBag','Walk',30,{gait:1,arms:ARM.bag}),
  C('walkPockets','Walk',30,{gait:1,arms:ARM.pockets}),C('walkLook','Walk',30,{gait:1,head:()=>[0.04,0.55,0]}),
  C('idleCup','Idle',7,{arms:ARM.cup}),C('idlePhone','Idle',7,{arms:ARM.phone,head:()=>[0.35,0,0]}),C('idleUmb','Idle',7,{arms:ARM.umb}),C('idlePockets','Idle',7,{arms:ARM.pockets}),C('look','Idle',7,{mul:3,head:LOOK}),C('dance','Idle',16,{arms:ARM.dance,dur:1,head:u=>[0.06,0.12*S2(u),0.07*S2(u)]}),C('sitG','Sitting',2,{at:0.4,dur:1,legs:LEGP.out,arms:ARM.back}),
  C('up','Idle',15,{arms:ARM.up,dur:2}),C('pump','Idle',20,{arms:ARM.pump,dur:0.5}),C('lift','Idle',10,{arms:ARM.lift,dur:0.1}),C('wave','Idle',20,{arms:ARM.wave,dur:1.2}),
  ...(perf?[C('gtr','Idle',24,{ik:IK.gtr,dur:1,head:u=>[0.2+0.06*Math.max(0,S2(u*2)),0.14,0.03*S2(u)]}),C('gtrS','Sitting',24,{ik:IK.gtrS,dur:1,at:0.4,head:u=>[0.3+0.05*Math.max(0,S2(u*2)),0.18,0]}),C('bass','Idle',20,{ik:IK.bass,dur:1,head:u=>[0.18+0.05*Math.max(0,S2(u*2)),0.15,0]}),C('bassL','Idle',20,{ik:IK.bassL,dur:1,head:u=>[0.18+0.05*Math.max(0,S2(u*2)),-0.15,0]}),
    C('violin','Idle',20,{ik:IK.violin,dur:1.4,head:()=>[0.25,0.3,0.22]}),C('accordion','Sitting',16,{ik:IK.accordion,dur:1.6,at:0.4,head:u=>[0.1,0.12*S2(u),0]}),
    C('sax','Idle',16,{ik:IK.sax,dur:1,head:()=>[0.12,0,0]}),C('trumpet','Idle',16,{ik:IK.trumpet,dur:1,head:()=>[-0.05,0,0]}),C('ubass','Idle',16,{ik:IK.ubass,dur:1,head:()=>[0.15,0.35,0]}),
    C('piano','Sitting',16,{ik:IK.piano,dur:1.5,at:0.4,head:u=>[0.22,0.1*S2(u*2),0]}),C('drum','Sitting',24,{ik:IK.drum,dur:0.6,at:0.4,head:u=>[0.15+0.04*S4(u),0,0]}),C('djembe','Sitting',20,{ik:IK.djembe,dur:0.5,at:0.4,head:()=>[0.25,0,0]}),
    C('paint','Sitting',12,{ik:IK.paint,dur:2.4,at:0.4,head:()=>[0.05,0,0]}),C('paintS','Idle',12,{ik:IK.paintS,dur:2.4,head:()=>[0.05,0,0]}),C('reins','Sitting',8,{ik:IK.reins,dur:1.6,at:0.4,head:u=>[0.05,0.25*S2(u*0.5),0]}),
    C('juggle','Idle',24,{ik:IK.juggle,dur:0.6,head:()=>[-0.35,0,0]}),C('balloon','Idle',8,{ik:IK.balloon,dur:2,head:()=>[-0.05,0,0]}),C('dj','Idle',16,{ik:IK.dj,dur:1,head:u=>[0.3+0.08*Math.abs(S4(u)),0,0]}),C('book','Sitting',4,{ik:IK.book,dur:1,at:0.4,head:()=>[0.45,0,0]}),
    C('poi','Idle',24,{ik:IK.poi,dur:0.84,head:()=>[0.08,0,0]}),C('hang','Idle',4,{arms:ARM.hang,dur:1,head:()=>[-0.1,0,0]}),C('present','Idle',10,{arms:ARM.present,dur:2.4,head:u=>[0,-0.3+0.1*S2(u),0]}),C('runBall','Run',30,{arms:ARM.dribble})]:[])]
  .map(c=>({...c,src:pre+c.src}));
const ULT=[C('walk','Walk',30,{gait:1}),C('idle','Idle',12),C('idle2','Idle_Neutral',12),C('wave','Wave',20),C('talk','Interact',20),C('run','Run',30),C('walkCup','Walk',30,{gait:1,arms:ARM.cup}),C('walkPhone','Walk',30,{gait:1,arms:ARM.phone1,head:()=>[0.38,0,0]}),
  C('walkUmb','Walk',30,{gait:1,arms:ARM.umb}),C('walkPockets','Walk',30,{gait:1,arms:ARM.pockets}),C('walkLook','Walk',30,{gait:1,head:()=>[0.04,0.55,0]}),C('idlePhone','Idle',12,{arms:ARM.phone,head:()=>[0.35,0,0]}),C('look','Idle',12,{mul:2,head:LOOK}),
  C('idleUmb','Idle',12,{arms:ARM.umb})];/* (standing in the rain: without it the umbrella hung from a lowered hand, through the head) */
/* the style: heads a touch bigger, a fuller upper body (so the legs read shorter), every surface puffed out a little and shaded
   smooth (never the hands: puffed they swell into mitts); small soft eyes on the face. Calm, still people.
   Hands smaller than the models', the Ultimate ones' fingers curled in at rest */
const CUTE={head:1.06,headU:1,torso:1.08,puff:0.015,hand:0.8,handU:0.84};
/* (HeadTop, HeadMid: not bones, points on the crown and straight below it, carried by the head: hats sit there and tilt with it) */
const HTRACK=['Palm.R','Palm.L','Head','Foot.L','Foot.R','Neck','Hips','HeadTop','HeadMid'],UTRACK=['Wrist.R','Wrist.L','Head','Foot.L','Foot.R','Neck','Hips','HeadTop','HeadMid'];
const HANDRE=/^(Palm|MiddleHand|Fingers|Thumb|Wrist|Index|Middle|Ring|Pinky)/;
/* the kits: file, height (m), roles by material, clips, tracked bones (hands for props and wristbands, head, feet for the stride) */
export const SPECS={
  man:{f:'people/Man.glb',h:1.79,roles:{...HUM_R},limbs:[['UpperArm',3],['LowerArm',3],['UpperLeg',5],['LowerLeg',5]],clips:MOD('Man_',1),track:HTRACK},
  suit:{f:'people/Man_in_Suit.glb',h:1.8,roles:{...HUM_R,Shirt:3,Pants:7,Details:4,TieTexture:4},clips:MOD('Man_'),track:HTRACK},
  woman:{f:'people/Woman.glb',h:1.67,roles:{...HUM_R,Shirt:4,LightJacket:3,Jacket:7},clips:MOD('Female_',1),track:HTRACK},
  casual:{f:'people/Woman_Casual.glb',h:1.65,roles:{...HUM_R,Socks:4},limbs:[['UpperArm',3],['LowerArm',3]],clips:MOD('Female_'),track:HTRACK},
  dress:{f:'people/Woman_in_Dress.glb',h:1.66,roles:{...HUM_R,Dress:3},limbs:[['UpperArm',4],['LowerArm',4],['UpperLeg',5],['LowerLeg',5]],/* a cardigan and tights */clips:MOD('Female_'),track:HTRACK},
  /* the Ultimate pack: richer, heavier (6k triangles): a few of them, in their own clothes, only skin and hair tinted */
  hoodie:{f:'people/Hoodie_Character.glb',h:1.76,roles:{Skin:1,Hair:2,Eyebrows:9},limbs:[['UpperLeg',5],['LowerLeg',5]],clips:ULT,track:UTRACK,ult:1},
  business:{f:'people/Business_Man.glb',h:1.8,roles:{Skin:1,Hair:2,Eyebrows:9},clips:ULT,track:UTRACK,ult:1},
  casual2:{f:'people/Casual_Character.glb',h:1.75,roles:{Skin:1,Skin_Darker:1,Hair:2,Eyebrows:9},clips:ULT,track:UTRACK,ult:1},
  punk:{f:'people/Punk.glb',h:1.7,roles:{Skin:1},eyes:'Brown',faceSkin:['Hair_Brown','Black'],clips:ULT,track:UTRACK,ult:1},
  worker:{f:'people/Worker.glb',h:1.78,roles:{Skin:1,Eyebrows:9,Moustache:8},clips:ULT,track:UTRACK,ult:1},
  womanA:{f:'people/Animated_Woman_A.glb',h:1.68,roles:{Skin:1},eyes:'Brown',faceSkin:['Hair_Brown'],clips:ULT,track:UTRACK,ult:1},
  womanB:{f:'people/Animated_Woman_B.glb',h:1.68,roles:{Skin:1},eyes:'Brown',clips:ULT,track:UTRACK,ult:1},
  /* animals: length (nose to tail) instead of height */
  pigeon:{f:'animals/Pigeon.glb',len:0.27,roles:{Pigeon_Main:3,Pigeon_Secondary:4},clips:[['idle','Idle',12],['walk','Walk',24],['peck','Bite_Front',24],['hop','Jump',24],['bob','Yes',20]].map(([k,src,fps])=>({k,src,fps})),track:['Head']},
  rat:{f:'animals/Rat.glb',len:0.34,roles:{Grey:3,Pink:1},clips:[['idle','Rat_Idle',12],['walk','Rat_Walk',24],['run','Rat_Run',30]].map(([k,src,fps])=>({k,src,fps})),track:[]},
  raccoon:{f:'animals/Raccoon.glb',len:0.82,roles:{},clips:[['idle','Idle',8],['walk','Walk',24],['run','Run',30],['eat','Idle_Eating',12]].map(([k,src,fps])=>({k,src,fps})),track:['Head']},
  shiba:{f:'animals/Shiba_Inu.glb',len:0.8,roles:{Main:3,Main_Light:4},clips:[['idle','Idle',10],['walk','Walk',30],['gallop','Gallop',30],['eat','Eating',12],['sniff','Idle_2_HeadLow',10]].map(([k,src,fps])=>({k,src,fps})),track:['Head','Neck3']},
  gull:{f:'animals/Seagull_PolyGoogle.glb',len:0.5,rot:-Math.PI/2,roles:{},clips:[],track:[],still:1},
  gullFly:{f:'animals/Flying_Seagull_PolyGoogle.glb',span:1.25,rot:-Math.PI/2,roles:{lambert5SG:3},clips:[],track:[],still:1,flap:1},
  squirrel:{f:'animals/Squirrel_PolyGoogle.glb',len:0.42,roles:{},clips:[],track:[],still:1},
  duck:{f:'animals/Duck_PolyGoogle.glb',len:0.5,roles:{},clips:[],track:[],still:1},
  /* the calèche horses (White_Horse, Quaternius, CC0): coat, mane, muzzle and hooves tinted per horse; trot = the gallop played slow */
  horse:{f:'animals/White_Horse.glb',h:2.2,quad:1,roles:{Main:3,Main_Light:4,Hair:2,Muzzle:5,Hooves:6},clips:[['idle','Idle',10],['walk','Walk',30],['trot','Gallop',30],['eat','Eating',12],['low','Idle_Headlow',10],['idle2','Idle_2',10]].map(([k,src,fps])=>({k,src,fps})),track:['Head','Neck3']},
};

// ---------------------------------------------------------------- baking
let lastY=0;const tick=async(force)=>{if(force||performance.now()-lastY>6){await new Promise(r=>setTimeout(r,0));lastY=performance.now();}};/* (the bake yields every few milliseconds: no frame waits on it for long) */
function findClip(gl,src){return gl.animations.find(a=>a.name===src)||gl.animations.find(a=>a.name.endsWith('|'+src));}
async function buildKit(name,spec,gl){
  const root=gl.scene;root.updateMatrixWorld(true);
  const meshes=[];root.traverse(o=>{if(o.isMesh)meshes.push(o);});
  const hum=!!spec.h&&!spec.quad;/* people: the cute style, the stroll, a face */
  // ---- merge every primitive: base positions (bind space for skinned ones, world for still ones), skin slots, role, colour, uv
  const slots=[];/* [bone, boneInverse, post] per (mesh, joint); the last one is the identity for still meshes */const ID=slots.length;slots.push(null);
  let nv=0;for(const me of meshes)nv+=me.geometry.attributes.position.count;
  const P=new Float32Array(nv*3),SI=new Uint16Array(nv*4),SW=new Float32Array(nv*4),MI=new Uint16Array(nv),C=new Float32Array(nv*3),UV=new Float32Array(nv*2),idx=[];
  const mats=[];let o=0,tex=null;
  for(const me of meshes){const g=me.geometry,pa=g.attributes.position,n=pa.count,sk=me.isSkinnedMesh,ml=Array.isArray(me.material)?me.material:[me.material];
    const pre=sk?me.bindMatrix:me.matrixWorld,post=sk?new THREE.Matrix4().multiplyMatrices(me.matrixWorld,me.bindMatrixInverse):null;
    const s0=slots.length;if(sk)me.skeleton.bones.forEach((b,j)=>slots.push([b,me.skeleton.boneInverses[j],post]));
    const vm=new Int32Array(n).fill(-1);/* material per vertex (groups) */
    const grp=g.groups.length?g.groups:[{start:0,count:g.index?g.index.count:n,materialIndex:0}];
    for(const gr of grp){const m=ml[gr.materialIndex||0];let mi=mats.indexOf(m);if(mi<0){mi=mats.length;mats.push(m);}if(m.map&&!tex)tex=m.map;
      for(let k=gr.start;k<gr.start+gr.count;k++){const vi=g.index?g.index.getX(k):k;vm[vi]=mi;idx.push(o+vi);}}
    const uv=g.attributes.uv,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;
    for(let i=0;i<n;i++){_v.fromBufferAttribute(pa,i).applyMatrix4(pre);P[(o+i)*3]=_v.x;P[(o+i)*3+1]=_v.y;P[(o+i)*3+2]=_v.z;
      const m=mats[Math.max(0,vm[i])];C[(o+i)*3]=m.color.r;C[(o+i)*3+1]=m.color.g;C[(o+i)*3+2]=m.color.b;MI[o+i]=Math.max(0,vm[i]);
      if(uv){UV[(o+i)*2]=uv.getX(i);UV[(o+i)*2+1]=uv.getY(i);}
      if(sk)for(let k=0;k<4;k++){SI[(o+i)*4+k]=s0+si.getComponent(i,k);SW[(o+i)*4+k]=sw.getComponent(i,k);}else{SI[(o+i)*4]=ID;SW[(o+i)*4]=1;}}
    o+=n;}
  // ---- weld: the models are flat-shaded with every face's corners split; shading from the shader instead,
  // the shared corners can merge: a third of the vertices to animate, the same look
  let bx0=1e9,bx1=-1e9;for(let i=0;i<nv*3;i++){bx0=Math.min(bx0,P[i]);bx1=Math.max(bx1,P[i]);}const qs=(bx1-bx0)*2e-5||1e-6;
  const key=new Map(),remap=new Int32Array(nv),keep=[];
  for(let i=0;i<nv;i++){const k=Math.round(P[i*3]/qs)+','+Math.round(P[i*3+1]/qs)+','+Math.round(P[i*3+2]/qs)+','+MI[i]+(tex?','+Math.round(UV[i*2]*4096)+','+Math.round(UV[i*2+1]*4096):'');
    let j=key.get(k);if(j===undefined){j=keep.length;key.set(k,j);keep.push(i);}remap[i]=j;}
  const NV=keep.length,tri=[];for(let i=0;i<idx.length;i+=3){const a=remap[idx[i]],b=remap[idx[i+1]],c=remap[idx[i+2]];if(a!==b&&b!==c&&a!==c)tri.push(a,b,c);}
  /* (the smooth normals average over every vertex at one spot, whatever its material: no seams where the shirt meets the skin) */
  const gk=new Map(),GI=new Int32Array(NV);let ng=0;for(let j=0;j<NV;j++){const i=keep[j],k=Math.round(P[i*3]/qs)+','+Math.round(P[i*3+1]/qs)+','+Math.round(P[i*3+2]/qs);let g=gk.get(k);if(g===undefined){g=ng++;gk.set(k,g);}GI[j]=g;}
  const role=new Float32Array(NV),col=new Float32Array(NV*3),uvs=tex?new Float32Array(NV*2):null,R=spec.roles||{};
  const LB=spec.limbs||[];/* bare skin by bone: autumn sleeves and trousers over arms and legs the model left bare */
  for(let j=0;j<NV;j++){const i=keep[j],m=mats[MI[i]];role[j]=R[m.name]||0;
    if(role[j]===1&&LB.length){let bw=0,bs=0;for(let k=0;k<4;k++)if(SW[i*4+k]>bw){bw=SW[i*4+k];bs=SI[i*4+k];}const bn=slots[bs]?slots[bs][0].name:'';for(const [pre,r] of LB)if(bn.startsWith(pre)){role[j]=r;break;}}col[j*3]=C[i*3];col[j*3+1]=C[i*3+1];col[j*3+2]=C[i*3+2];if(uvs){uvs[j*2]=UV[i*2];uvs[j*2+1]=UV[i*2+1];}}
  /* the hands: how much each vertex rides them (no puff there); bare hands take role 10, skin or gloves by the person */
  const handW=new Float32Array(NV);if(hum)for(let j=0;j<NV;j++){const i=keep[j];for(let k=0;k<4;k++){const sl=slots[SI[i*4+k]];if(sl&&HANDRE.test(sl[0].name))handW[j]+=SW[i*4+k];}if(role[j]===1&&handW[j]>0.5)role[j]=10;}
  // ---- bones, and the skinning of every kept vertex by the current pose
  const bones=[];root.traverse(b=>{if(b.isBone)bones.push(b);});const BN=n=>{const q=THREE.PropertyBinding.sanitizeNodeName(n);return bones.find(b=>b.name===q)||null;};/* (the loader strips the dots from bone names) */const rest=bones.map(b=>[b.position.clone(),b.quaternion.clone(),b.scale.clone()]);
  const toRest=()=>bones.forEach((b,i)=>{b.position.copy(rest[i][0]);b.quaternion.copy(rest[i][1]);b.scale.copy(rest[i][2]);});
  const SM=new Float32Array(slots.length*16);SM.set(new THREE.Matrix4().elements,ID*16);
  const skinTo=(OUT,fo)=>{for(let s=0;s<slots.length;s++){if(s===ID)continue;const [b,inv,post]=slots[s];_m.multiplyMatrices(b.matrixWorld,inv).premultiply(post);SM.set(_m.elements,s*16);}
    for(let j=0;j<NV;j++){const i=keep[j],x=P[i*3],y=P[i*3+1],z=P[i*3+2];let rx=0,ry=0,rz=0;
      for(let k=0;k<4;k++){const w=SW[i*4+k];if(!w)continue;const e=SI[i*4+k]*16;rx+=w*(SM[e]*x+SM[e+4]*y+SM[e+8]*z+SM[e+12]);ry+=w*(SM[e+1]*x+SM[e+5]*y+SM[e+9]*z+SM[e+13]);rz+=w*(SM[e+2]*x+SM[e+6]*y+SM[e+10]*z+SM[e+14]);}
      OUT[fo+j*3]=rx;OUT[fo+j*3+1]=ry;OUT[fo+j*3+2]=rz;}};
  const HIPS=BN('Hips'),ABD=BN('Abdomen'),HEAD=BN('Head'),ROLL=BN('Chest')||BN('Torso');
  // ---- the face: dot eyes and rosy cheeks are drawn by the shader from face coordinates (the rest pose's: they ride the head);
  // the model's own eyes become skin
  let face=null,upm=1,HTOP=null,HMID=null,hr=0,NR=null;const QR=new THREE.Quaternion();/* (NR: the face's own normals, at rest; QR: the head then, undone) */
  if(hum){toRest();root.updateMatrixWorld(true);const RP=new Float32Array(NV*3);skinTo(RP,0);
    let y0=1e9,y1=-1e9;for(let j=0;j<NV;j++){y0=Math.min(y0,RP[j*3+1]);y1=Math.max(y1,RP[j*3+1]);}upm=(y1-y0)/spec.h;/* (bake units per metre) */
    const hw=new Float32Array(NV);for(let j=0;j<NV;j++){const i=keep[j];for(let k=0;k<4;k++){const sl=slots[SI[i*4+k]];if(sl&&sl[0].name==='Head')hw[j]+=SW[i*4+k];}}
    /* the crown, in the head bone's own frame (it rides every nod), and the head's half width: where a hat sits, and its size */
    if(HEAD){let tx=0,tz=0,tn=0,ty=-1e9,hx0=1e9,hx1=-1e9;for(let j=0;j<NV;j++)if(hw[j]>0.5){tx+=RP[j*3];tz+=RP[j*3+2];tn++;ty=Math.max(ty,RP[j*3+1]);hx0=Math.min(hx0,RP[j*3]);hx1=Math.max(hx1,RP[j*3]);}
      if(tn){HTOP=HEAD.worldToLocal(new THREE.Vector3(tx/tn,ty,tz/tn));HMID=HEAD.worldToLocal(new THREE.Vector3(tx/tn,ty-(hx1-hx0)/2,tz/tn));hr=(hx1-hx0)/2*(spec.ult?CUTE.headU:CUTE.head);}}
    const eye=new Set();for(let j=0;j<NV;j++)if(hw[j]>0.5&&(/^Eyes?$/.test(mats[MI[keep[j]]].name)||mats[MI[keep[j]]].name===spec.eyes))eye.add(j);/* (on the head only: the Man's shoes share the eyes' black) */
    if(eye.size>4){let hx=0,hz=0,hn=0;for(let j=0;j<NV;j++)if(hw[j]>0.5){hx+=RP[j*3];hz+=RP[j*3+2];hn++;}hx/=hn||1;hz/=hn||1;
      const EL=[0,0,0,0],ER=[0,0,0,0];for(const j of eye){const A=RP[j*3]>hx?EL:ER;A[0]+=RP[j*3];A[1]+=RP[j*3+1];A[2]+=RP[j*3+2];A[3]++;}
      if(EL[3]&&ER[3]){for(const A of [EL,ER])for(let k=0;k<3;k++)A[k]/=A[3];
        const ex=(EL[0]+ER[0])/2,ey=(EL[1]+ER[1])/2,ez=Math.max(EL[2],ER[2]),D=Math.hypot(EL[0]-ER[0],EL[2]-ER[2])||1,fs=Math.sign(ez-hz)||1;let su=-1;
        face=new Float32Array(NV*3);for(let j=0;j<NV;j++){if(hw[j]>0.5){face[j*3]=(RP[j*3]-ex)/D;face[j*3+1]=(RP[j*3+1]-ey)/D;face[j*3+2]=(ez-RP[j*3+2])*fs/D;if(su<0&&role[j]===1&&!eye.has(j))su=j;}else{face[j*3+1]=-9;face[j*3+2]=9;}}
        for(const j of eye){role[j]=1;if(uvs&&su>=0){uvs[j*2]=uvs[su*2];uvs[j*2+1]=uvs[su*2+1];}}
        /* brows modelled in the hair (no Eyebrows of their own): heavy and dark, a scowl; softened like the others */
        if(!mats.some(m=>m.name==='Eyebrows'))for(let j=0;j<NV;j++)if(role[j]===2&&hw[j]>0.5&&Math.abs(face[j*3])<1.3&&face[j*3+1]>0.02&&face[j*3+1]<0.5&&face[j*3+2]<0.45)role[j]=9;
        /* the face made plain: nose, lips, brows and sockets smoothed into one soft surface (the dome below, met to the head
           round it), the features drawn by the shader instead; eyes, brows, moustache and odd bits on the face sink under it as skin */
        {const ss=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);},FS=new Set(spec.faceSkin||[]);
          const fm=j=>{const n=mats[MI[keep[j]]].name;return hw[j]>0.5&&(role[j]===1||role[j]===9||eye.has(j)||FS.has(n)||n==='Moustache');};
          const fw=j=>{const x=Math.abs(face[j*3]),y=face[j*3+1],z=face[j*3+2];return (1-ss(0.85,1.15,x))*(1-ss(0.55,0.85,y))*ss(-1.3,-1.0,y)*(1-ss(0.5,0.8,z));};
          /* per spot (every material at one position moves as one): holds skin, holds a face part, its weight */
          const gS=new Uint8Array(ng),gF=new Uint8Array(ng),gW=new Float32Array(ng),gJ=new Int32Array(ng).fill(-1);
          for(let j=0;j<NV;j++){if(hw[j]<=0.5)continue;const g=GI[j];if(gJ[g]<0)gJ[g]=j;if(fm(j)){gF[g]=1;if(role[j]===1&&!eye.has(j))gS[g]=1;}gW[g]=Math.max(gW[g],fw(j));}
          /* the smooth surface: a gentle dome, plus whatever smooth correction (a membrane, relaxed over the face's own edge) meets the
             head round it; the nose, lips and sockets inside it are gone */
          const Q=(x,y)=>0.32*x*x+0.12*(y+0.5)*(y+0.5),U=new Int32Array(ng).fill(-1),ug=[];
          for(let g=0;g<ng;g++)if(gJ[g]>=0&&gS[g]&&gW[g]>0){U[g]=ug.length;ug.push(g);}
          const sk=j=>role[j]===1&&!eye.has(j),nb=ug.map(()=>new Set());for(let t=0;t<tri.length;t+=3)if(sk(tri[t])&&sk(tri[t+1])&&sk(tri[t+2]))for(let a=0;a<3;a++){const g=GI[tri[t+a]];if(U[g]<0)continue;for(let b=1;b<3;b++){const h=GI[tri[t+(a+b)%3]];if(h!==g&&gJ[h]>=0)nb[U[g]].add(h);}}
          const res=g=>{const j=gJ[g];return face[j*3+2]-Q(face[j*3],face[j*3+1]);},H=new Float32Array(ug.length);
          let hb=0,hn=0;const NB=nb.map(S=>[...S]);NB.forEach(L=>{for(const h of L)if(U[h]<0){hb+=res(h);hn++;}});H.fill(hn?hb/hn:0);
          /* (and spread evenly across it, so no fold of the old nose or lips turns over and shades dark) */
          const HX=new Float32Array(ug.length),HY=new Float32Array(ug.length);ug.forEach((g,u)=>{HX[u]=face[gJ[g]*3];HY[u]=face[gJ[g]*3+1];});
          const gO=new Uint8Array(ng);for(let j=0;j<NV;j++)if(!fm(j))gO[GI[j]]=1;/* (spots shared with hair or the rest stay put across) */
          /* the holes in the face's skin (the mouth's slit, the eyes' openings): each closed with a fan of triangles, both ways round
             (their shading is borrowed below), so nothing shows through */
          {const ec=new Map(),ek=(a,b)=>a<b?a*ng+b:b*ng+a,gk=new Int32Array(ng).fill(-1);
            for(let t=0;t<tri.length;t+=3)if(sk(tri[t])&&sk(tri[t+1])&&sk(tri[t+2]))for(let a=0;a<3;a++){const g=GI[tri[t+a]],h=GI[tri[t+(a+1)%3]];gk[g]=tri[t+a];if(g!==h){const k=ek(g,h);ec.set(k,(ec.get(k)||0)+1);}}
            const bn=new Map();for(const [k,c] of ec)if(c===1){const g=Math.floor(k/ng),h=k%ng;for(const [p,q] of [[g,h],[h,g]]){if(!bn.has(p))bn.set(p,[]);bn.get(p).push(q);}}
            const seen=new Set();for(const g0 of bn.keys()){if(seen.has(g0))continue;const loop=[g0];seen.add(g0);let ok=bn.get(g0).length===2,prev=-1,cur=g0;
              for(;;){const L=bn.get(cur);if(L.length!==2)ok=false;const nx=L[0]!==prev?L[0]:L[1];if(nx===g0||seen.has(nx))break;seen.add(nx);loop.push(nx);prev=cur;cur=nx;}
              const ins=loop.filter(g=>U[g]>=0&&gW[g]>0.1).length;if(!ok||loop.length<3||loop.length>80||ins<loop.length*0.6)continue;
              for(let k=1;k+1<loop.length;k++){const a=gk[loop[0]],b=gk[loop[k]],c=gk[loop[k+1]];tri.push(a,b,c,a,c,b);}}}
          for(let it=0;it<600;it++)for(let u=0;u<ug.length;u++){const L=NB[u];if(!L.length)continue;let sm=0,sx=0,sy=0;
            for(const h of L){const v=U[h];if(v>=0){sm+=H[v];sx+=HX[v];sy+=HY[v];}else{sm+=res(h);sx+=face[gJ[h]*3];sy+=face[gJ[h]*3+1];}}H[u]=sm/L.length;
            if(it<30&&!gO[ug[u]]){HX[u]=HX[u]*0.5+sx/L.length*0.5;HY[u]=HY[u]*0.5+sy/L.length*0.5;}}
          if(ug.length>8&&hn>4){const gD=new Float32Array(ng*3),M3=new THREE.Matrix3(),dv=new THREE.Vector3(),SX=new Float32Array(ug.length*3);
            ug.forEach((g,u)=>{const j=gJ[g],w=gW[g],x=face[j*3]+(HX[u]-face[j*3])*w,y=face[j*3+1]+(HY[u]-face[j*3+1])*w,t=Q(x,y)+H[u];
              SX[u*3]=x;SX[u*3+1]=y;SX[u*3+2]=t;gD[g*3]=x-face[j*3];gD[g*3+1]=y-face[j*3+1];gD[g*3+2]=(t-face[j*3+2])*w;});
            /* (eyes, brows, a moustache, the teeth: onto the new skin, a hair behind it, from its nearest spot: they close the mouth) */
            for(let g=0;g<ng;g++){const j=gJ[g];if(j<0||!gF[g]||gS[g]||gW[g]<=0)continue;const x=face[j*3],y=face[j*3+1],z=face[j*3+2];let bd=1e9,t=null;
              for(let u=0;u<ug.length;u++){const d=(SX[u*3]-x)**2+(SX[u*3+1]-y)**2;if(d<bd){bd=d;t=SX[u*3+2];}}if(t!==null)gD[g*3+2]=t+0.012-z;}
            for(let j=0;j<NV;j++){if(hw[j]<=0.5)continue;const g=GI[j],dx=gD[g*3],dy=gD[g*3+1],dz=gD[g*3+2];if(fm(j)&&gW[g]>0.05)role[j]=1;if(!dx&&!dy&&!dz)continue;
              const dr=-dz*D*fs,i=keep[j];face[j*3]+=dx;face[j*3+1]+=dy;face[j*3+2]+=dz;RP[j*3]+=dx*D;RP[j*3+1]+=dy*D;RP[j*3+2]+=dr;M3.set(0,0,0,0,0,0,0,0,0);
              for(let k=0;k<4;k++){const w=SW[i*4+k];if(!w)continue;const e=SI[i*4+k]*16,E=M3.elements;E[0]+=w*SM[e];E[1]+=w*SM[e+1];E[2]+=w*SM[e+2];E[3]+=w*SM[e+4];E[4]+=w*SM[e+5];E[5]+=w*SM[e+6];E[6]+=w*SM[e+8];E[7]+=w*SM[e+9];E[8]+=w*SM[e+10];}
              dv.set(dx*D,dy*D,dr).applyMatrix3(M3.invert());P[i*3]+=dv.x;P[i*3+1]+=dv.y;P[i*3+2]+=dv.z;}
            /* its shading: the smooth shape's own normal (a fit to the new skin), turned with the head in every frame, so the old folds,
               flattened, never catch the light */
            {const A=new Float64Array(36),B=new Float64Array(6);let n=0;for(let u=0;u<ug.length;u++){const x=SX[u*3],y=SX[u*3+1],q=[1,y,x*x,y*y,x*x*y,y*y*y];
                for(let a=0;a<6;a++){B[a]+=q[a]*SX[u*3+2];for(let b=0;b<6;b++)A[a*6+b]+=q[a]*q[b];}n++;}
              for(let i=0;i<6;i++){A[i*6+i]+=1e-6;let p=i;for(let r=i+1;r<6;r++)if(Math.abs(A[r*6+i])>Math.abs(A[p*6+i]))p=r;
                for(let k=0;k<6;k++){const t=A[i*6+k];A[i*6+k]=A[p*6+k];A[p*6+k]=t;}{const t=B[i];B[i]=B[p];B[p]=t;}
                for(let r=0;r<6;r++){if(r===i)continue;const m=A[r*6+i]/A[i*6+i];for(let k=i;k<6;k++)A[r*6+k]-=m*A[i*6+k];B[r]-=m*B[i];}}
              const c=[0,1,2,3,4,5].map(i=>B[i]/A[i*6+i]);
              if(n>12&&c.every(Number.isFinite)&&HEAD){NR=new Float32Array(NV*4);HEAD.getWorldQuaternion(QR);QR.invert();
                for(let j=0;j<NV;j++){if(hw[j]<=0.5)continue;const g=GI[j];if(!gF[g]||gW[g]<=0.3)continue;const x=face[j*3],y=face[j*3+1];
                  const sx=2*c[2]*x+2*c[4]*x*y,sy=c[1]+2*c[3]*y+c[4]*x*x+3*c[5]*y*y,l=Math.hypot(sx,sy,1);NR[j*4]=sx/l;NR[j*4+1]=sy/l;NR[j*4+2]=fs/l;NR[j*4+3]=ss(0.3,0.7,gW[g]);}}}
            /* (a triangle the flattening turned over, seen from the front, would be a hole: it gets a twin facing the right way) */
            {const fl=[];let sg=0;for(let t=0,n=tri.length;t<n;t+=3){const a=tri[t],b=tri[t+1],c=tri[t+2];if(gW[GI[a]]<=0.3||gW[GI[b]]<=0.3||gW[GI[c]]<=0.3||hw[a]<=0.5||hw[b]<=0.5||hw[c]<=0.5)continue;
              const ar=(face[b*3]-face[a*3])*(face[c*3+1]-face[a*3+1])-(face[c*3]-face[a*3])*(face[b*3+1]-face[a*3+1]);if(Math.abs(ar)<1e-6)continue;sg+=Math.sign(ar);fl.push(t,ar);}
              for(let k=0;k<fl.length;k+=2)if(Math.sign(fl[k+1])!==Math.sign(sg)){const t=fl[k];tri.push(tri[t],tri[t+2],tri[t+1]);}}}
          else console.warn('[people] no plain face for',name,ug.length,hn);}}}}
  // ---- bake each clip's frames: rest pose, the clip at time t, the style, the stroll, arms and head laid over it, every vertex skinned
  const mixer=new THREE.AnimationMixer(root);const clips=spec.still?[{k:'still',fps:1,frames:1,dur:1}]:[];
  for(const c of spec.clips){const ac=findClip(gl,c.src);if(!ac){console.warn('[people]',name,'has no clip',c.src);continue;}const dur=c.mul?ac.duration*c.mul:c.dur||ac.duration;clips.push({...c,ac,dur,frames:Math.max(1,Math.round(dur*c.fps))});}
  const NF=clips.reduce((s,c)=>s+c.frames,0),HQ=new Float32Array(NF*4),POS=new Float32Array(NF*NV*3),TR=spec.track||[],trB=TR.map(BN),TRK=new Float32Array(NF*TR.length*3);
  const setClip=(c,t)=>{toRest();mixer.stopAllAction();const a=mixer.clipAction(c.ac);a.reset().play();mixer.setTime(t);root.updateMatrixWorld(true);};
  const V=()=>new THREE.Vector3(),S0=V(),E0=V(),W0=V(),D0=V(),P0=V(),E1=V(),T0=V(),T1=V(),X0=V(),H0=V(),Y1=new THREE.Vector3(0,1,0),cl=THREE.MathUtils.clamp;
  const turn=(b,q)=>{b.getWorldQuaternion(_q2);q.multiply(_q2);b.parent.getWorldQuaternion(_q3).invert();b.quaternion.copy(_q3.multiply(q));b.updateMatrixWorld(true);};/* a rotation in model space, applied to a bone */
  const aimTip=(b,tip,dir)=>{b.getWorldPosition(_v);tip.getWorldPosition(_v2);_v2.sub(_v).normalize();turn(b,_q.setFromUnitVectors(_v2,X0.copy(dir).normalize()));};
  const aimAx=(b,ax,dir)=>{b.getWorldQuaternion(_q2);_v.copy(ax).applyQuaternion(_q2).normalize();turn(b,_q.setFromUnitVectors(_v,X0.copy(dir).normalize()));};
  const ARMB={};for(const sd of ['L','R'])ARMB[sd]=(spec.ult?['UpperArm','LowerArm','Wrist']:['UpperArm','LowerArm','Palm']).map(n=>BN(n+'.'+sd));
  const LEGB={};for(const sd of ['L','R'])LEGB[sd]=['UpperLeg','LowerLeg','Foot'].map(n=>BN(n+'.'+sd));
  const _fq=new THREE.Quaternion(),_fq2=new THREE.Quaternion();
  const legDirs=A=>{for(const sd of ['R','L']){const a=A[sd],ch=LEGB[sd];if(!a||!ch[0]||!ch[1]||!ch[2])continue;ch[2].getWorldQuaternion(_fq);for(let k=0;k<2;k++)aimTip(ch[k],ch[k+1],a[k]);ch[2].getWorldQuaternion(_fq2);turn(ch[2],_fq2.invert().premultiply(_fq));}};/* (the foot turned back as it was) */
  const armDirs=A=>{for(const sd of ['R','L']){const a=A[sd];if(!a)continue;const ch=ARMB[sd];for(let k=0;k<2;k++)if(ch[k]&&ch[k+1])aimTip(ch[k],ch[k+1],a[k]);}};
  /* a hand to a point: two-bone reach, the elbow kept low, out and a little back */
  const armIK=(sd,T)=>{const [U,L,W]=ARMB[sd];if(!U||!L||!W)return;U.getWorldPosition(S0);L.getWorldPosition(E0);W.getWorldPosition(W0);const a=S0.distanceTo(E0),b=E0.distanceTo(W0);
    D0.copy(T).sub(S0);const dl=cl(D0.length(),0.25*(a+b),0.995*(a+b));D0.normalize();const ca=cl((a*a+dl*dl-b*b)/(2*a*dl),-1,1),sa=Math.sqrt(1-ca*ca);
    P0.set(sd==='L'?0.55:-0.55,-1,-0.45);P0.addScaledVector(D0,-P0.dot(D0)).normalize();E1.copy(S0).addScaledVector(D0,a*ca).addScaledVector(P0,a*sa);
    aimTip(U,L,T1.copy(E1).sub(S0));L.getWorldPosition(E0);aimTip(L,W,T1.copy(S0).addScaledVector(D0,dl).sub(E0));};
  const headTurn=h=>{if(HEAD&&h&&(h[0]||h[1]||h[2]))turn(HEAD,_q.setFromEuler(_eu.set(h[0],h[1],h[2],'YXZ')));};
  const HND=['L','R'].map(sd=>ARMB[sd][2]).filter(Boolean);
  const cute=()=>{if(!hum)return;if(ABD)ABD.scale.multiplyScalar(CUTE.torso);if(HEAD)HEAD.scale.multiplyScalar(spec.ult?CUTE.headU:CUTE.head);for(const h of HND)h.scale.multiplyScalar(spec.ult?CUTE.handU:CUTE.hand);root.updateMatrixWorld(true);};
  /* the Ultimate hands: fingers splayed straight in every clip (claws); each joint from the knuckle (1 is the palm's own bone) curled in toward the palm, the side the thumb is on */
  const FG=spec.ult?['L','R'].map(sd=>({W:BN('Wrist.'+sd),I:BN('Index2.'+sd),P:BN('Pinky2.'+sd),M:BN('Middle2.'+sd),T:BN('Thumb3.'+sd),ch:['Index','Middle','Ring','Pinky'].map(f=>[2,3,4].map(k=>BN(f+k+'.'+sd)).filter(Boolean))})).filter(h=>h.W&&h.I&&h.P&&h.M&&h.T):[];
  const curl=()=>{for(const h of FG){h.W.getWorldPosition(W0);h.I.getWorldPosition(S0);h.P.getWorldPosition(E0);h.M.getWorldPosition(D0);h.T.getWorldPosition(P0);
    E0.sub(S0).normalize();D0.sub(W0).normalize();T0.crossVectors(E0,D0).normalize();if(P0.sub(W0).dot(T0)<0)T0.negate();T1.crossVectors(D0,T0).normalize();
    for(const c of h.ch)c.forEach((b,k)=>turn(b,_q.setFromAxisAngle(T1,[0.55,0.75,0.5][k])));}};
  // the stroll: each leg re-solved to its foot moved in (shorter steps, a lower lift); the knee stays in the clip's own bend plane
  const LEG={};if(hum&&HIPS){toRest();root.updateMatrixWorld(true);for(const sd of ['L','R']){const U=BN('UpperLeg.'+sd),L=BN('LowerLeg.'+sd),F=BN('Foot.'+sd);if(!U||!L||!F||L.parent!==U)continue;
    U.getWorldPosition(S0);L.getWorldPosition(E0);F.getWorldPosition(W0);L.getWorldQuaternion(_q).invert();LEG[sd]={U,L,F,a:S0.distanceTo(E0),b:E0.distanceTo(W0),axU:L.position.clone().normalize(),axL:W0.clone().sub(E0).applyQuaternion(_q).normalize()};}}
  const gaitPre=c=>{const n=c.frames,AL=[],AR=[],PZ=[];for(let f=0;f<n;f++){setClip(c,f/n*c.ac.duration);AL.push(LEG.L.F.getWorldPosition(V()));AR.push(LEG.R.F.getWorldPosition(V()));PZ.push(HIPS.getWorldPosition(H0).z);}
    const g={};for(const [sd,A] of [['L',AL],['R',AR]]){let zc=0,yg=1e9;A.forEach((p,f)=>{zc+=p.z-PZ[f];yg=Math.min(yg,p.y);});g[sd]={zc:zc/n,yg};}
    let sm=1e-6;for(let f=0;f<n;f++)sm=Math.max(sm,Math.abs(AL[f].z-AR[f].z));g.s=AL.map((p,f)=>(p.z-AR[f].z)/sm);return g;};
  const gaitApply=(g,f)=>{const s=g.s[f];HIPS.getWorldPosition(H0);
    for(const sd of ['L','R']){const L=LEG[sd],q=g[sd];L.U.getWorldPosition(S0);L.L.getWorldPosition(E0);L.F.getWorldPosition(W0);
      T0.set(W0.x,q.yg+(W0.y-q.yg)*G.lift,H0.z+q.zc+(W0.z-H0.z-q.zc)*G.stride);
      D0.copy(T0).sub(S0);const dl=Math.min(D0.length(),(L.a+L.b)*0.999);D0.normalize();const ca=cl((L.a*L.a+dl*dl-L.b*L.b)/(2*L.a*dl),-1,1),sa=Math.sqrt(1-ca*ca);
      P0.copy(E0).sub(S0);P0.addScaledVector(D0,-P0.dot(D0));if(P0.lengthSq()<1e-12)P0.set(0,0,1);P0.normalize();
      E1.copy(S0).addScaledVector(D0,L.a*ca).addScaledVector(P0,L.a*sa);aimAx(L.U,L.axU,T1.copy(E1).sub(S0));L.L.getWorldPosition(E0);
      T1.copy(S0).addScaledVector(D0,dl);aimAx(L.L,L.axL,E1.copy(T1).sub(E0));L.F.parent.worldToLocal(L.F.position.copy(T1));L.F.updateMatrixWorld(true);}
    if(ROLL){const r=G.roll*s;turn(ROLL,_q.setFromAxisAngle(Y1,r));if(HEAD)turn(HEAD,_q.setFromAxisAngle(Y1,-r*0.8));}/* the shoulders roll against the stride, the gaze stays ahead */
    const sw=G.swing*s;return {R:[n3(-0.12,-1,0.04+sw),n3(-0.03,-1,0.2+0.55*Math.max(0,s)+0.1*Math.min(0,s))],L:[n3(0.12,-1,0.04-sw),n3(0.03,-1,0.2+0.55*Math.max(0,-s)+0.1*Math.min(0,-s))]};};
  let f0=0;
  for(const c of clips){c.s=f0;const g=c.gait&&LEG.L&&LEG.R?gaitPre(c):null;
    for(let f=0;f<c.frames;f++){
      if(c.ac){const u=f/c.frames;setClip(c,c.at!==undefined?c.at*c.ac.duration:c.mul?(u*c.dur)%c.ac.duration:c.arms&&c.dur!==c.ac.duration?Math.min(c.ac.duration*0.25,1):u*c.ac.duration);/* (a held pose under arms that run on their own clock) */
        cute();if(c.legs)legDirs(c.legs(u));let A=g?gaitApply(g,f):null;if(c.arms){const B=c.arms(u);A=A?{...A,...B}:B;}if(A)armDirs(A);
        if(c.ik&&HIPS){const I=c.ik(u);HIPS.getWorldPosition(H0);for(const sd of ['R','L'])if(I[sd])armIK(sd,T0.fromArray(I[sd]).multiplyScalar(upm*CUTE.torso).add(H0));}
        if(c.head)headTurn(c.head(u));curl();}
      skinTo(POS,(f0+f)*NV*3);if(NR){HEAD.getWorldQuaternion(_q);_q.multiply(QR);HQ.set([_q.x,_q.y,_q.z,_q.w],(f0+f)*4);}
      trB.forEach((b,k)=>{if(b)b.getWorldPosition(_v);else if(TR[k]==='HeadTop'&&HTOP)HEAD.localToWorld(_v.copy(HTOP));else if(TR[k]==='HeadMid'&&HMID)HEAD.localToWorld(_v.copy(HMID));else _v.set(0,0,0);TRK.set([_v.x,_v.y,_v.z],((f0+f)*TR.length+k)*3);});await tick();}
    f0+=c.frames;}
  mixer.stopAllAction();toRest();
  // ---- normalise on the first frame: feet on y = 0, centred, the asked height (people) or length (animals); facing +z
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;for(let j=0;j<NV;j++){const x=POS[j*3],y=POS[j*3+1],z=POS[j*3+2];x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);z0=Math.min(z0,z);z1=Math.max(z1,z);}
  const k=spec.h?spec.h/(y1-y0):spec.span?spec.span/(spec.rot?z1-z0:x1-x0):spec.len/Math.max(z1-z0,x1-x0),cx=(x0+x1)/2,cz=(z0+z1)/2,rot=spec.rot||0,cr=Math.cos(rot),sr=Math.sin(rot);
  const fix=(A,i)=>{const x=(A[i]-cx)*k,y=(A[i+1]-y0)*k,z=(A[i+2]-cz)*k;A[i]=cr*x+sr*z;A[i+1]=y;A[i+2]=-sr*x+cr*z;};
  for(let i=0;i<POS.length;i+=3)fix(POS,i);for(let i=0;i<TRK.length;i+=3)fix(TRK,i);
  // ---- smooth normals for every frame (octahedral, one half float: the texture's spare alpha), and the people puffed out along them
  const NI=new Uint16Array(NF*NV);{const GN=new Float32Array(ng*3),pf=hum?CUTE.puff:0;
    for(let f=0;f<NF;f++){const o=f*NV*3;GN.fill(0);if(NR)_q.fromArray(HQ,f*4);
      for(let t=0;t<tri.length;t+=3){const a=o+tri[t]*3,b=o+tri[t+1]*3,c=o+tri[t+2]*3,ux=POS[b]-POS[a],uy=POS[b+1]-POS[a+1],uz=POS[b+2]-POS[a+2],vx=POS[c]-POS[a],vy=POS[c+1]-POS[a+1],vz=POS[c+2]-POS[a+2];
        const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const q of [GI[tri[t]]*3,GI[tri[t+1]]*3,GI[tri[t+2]]*3]){GN[q]+=nx;GN[q+1]+=ny;GN[q+2]+=nz;}}
      for(let j=0;j<NV;j++){const g=GI[j]*3;let x=GN[g],y=GN[g+1],z=GN[g+2];const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;if(NR&&NR[j*4+3]){const b=NR[j*4+3];_v.fromArray(NR,j*4).applyQuaternion(_q);x+=(_v.x-x)*b;y+=(_v.y-y)*b;z+=(_v.z-z)*b;const m=Math.hypot(x,y,z)||1;x/=m;y/=m;z/=m;}NI[f*NV+j]=octE(x,y,z);if(pf){const q=pf*(1-Math.min(1,handW[j]));POS[o+j*3]+=x*q;POS[o+j*3+1]+=(y+1)*q;POS[o+j*3+2]+=z*q;}}
      if((f&15)===15)await tick();}}
  // ---- the texture: half floats, frame after frame (xyz the position, w the normal)
  const H=Math.ceil(NF*NV/VW),data=new Uint16Array(VW*H*4),hf=THREE.DataUtils.toHalfFloat;
  for(let i=0;i<NF*NV;i++){data[i*4]=hf(POS[i*3]);data[i*4+1]=hf(POS[i*3+1]);data[i*4+2]=hf(POS[i*3+2]);data[i*4+3]=hf(NI[i]);}
  const vt=new THREE.DataTexture(data,VW,H,THREE.RGBAFormat,THREE.HalfFloatType);vt.minFilter=vt.magFilter=THREE.NearestFilter;vt.generateMipmaps=false;vt.needsUpdate=true;vt.onUpdate=()=>{vt.image.data=null;};/* (once on the GPU the CPU copy goes: the page lives close to its memory limit) */
  // ---- geometry: frame 0 as the plain position (bounds, and anything drawing it unanimated), role, colour, uv, face
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(POS.slice(0,NV*3),3));geo.setAttribute('aRole',new THREE.BufferAttribute(role,1));geo.setAttribute('aCol',new THREE.BufferAttribute(col,3));
  if(uvs)geo.setAttribute('uv',new THREE.BufferAttribute(uvs,2));if(face)geo.setAttribute('aFace',new THREE.BufferAttribute(face,3));geo.setIndex(tri);
  const kit={name,spec,nv:NV,nf:NF,vt,geo,tex,clips:{},trk:TRK,tn:TR.length,hr:hr*k,tri:tri.length/3,lod:null,face:!!face,smooth:!spec.still};
  for(const c of clips)kit.clips[c.k]={s:c.s,n:c.frames,fps:c.frames/c.dur,dur:c.dur};
  kit.lod=lodIndex(kit,POS,spec.h&&!spec.quad?0.07:0.03);kit.lod2=lodIndex(kit,POS,spec.h&&!spec.quad?0.2:0.08);/* (a third, past 45 m: a few hundred faces, a figure a dozen pixels tall) */
  if(kit.clips.walk&&!spec.still)kit.stride=strideOf(kit,POS,'walk');if(kit.clips.run)kit.runStride=strideOf(kit,POS,'run');if(kit.clips.trot)kit.trotStride=strideOf(kit,POS,'trot');
  return kit;}
/* a unit normal as one small integer (octahedral, 45 × 45: exact in a half float) */
const ON=45;function octE(x,y,z){const s=Math.abs(x)+Math.abs(y)+Math.abs(z)||1;let u=x/s,v=z/s;if(y<0){const a=(1-Math.abs(v))*(u<0?-1:1),b=(1-Math.abs(u))*(v<0?-1:1);u=a;v=b;}return Math.round((u*0.5+0.5)*(ON-1))+Math.round((v*0.5+0.5)*(ON-1))*ON;}
/* a far index: vertices clustered on a grid (per material role), the same vertices animating, a quarter of the faces */
function lodIndex(kit,POS,cell){const NV=kit.nv,I=kit.geo.index.array,rep=new Int32Array(NV),m=new Map(),ro=kit.geo.attributes.aRole.array,co=kit.geo.attributes.aCol.array;
  for(let j=0;j<NV;j++){const k=Math.floor(POS[j*3]/cell)+','+Math.floor(POS[j*3+1]/cell)+','+Math.floor(POS[j*3+2]/cell)+','+ro[j]+','+Math.round(co[j*3]*50)+Math.round(co[j*3+1]*50);let r=m.get(k);if(r===undefined){r=j;m.set(k,j);}rep[j]=r;}
  const out=[],seen=new Set();for(let i=0;i<I.length;i+=3){const a=rep[I[i]],b=rep[I[i+1]],c=rep[I[i+2]];if(a===b||b===c||a===c)continue;const s=[a,b,c].sort((p,q)=>p-q).join(',');if(seen.has(s))continue;seen.add(s);out.push(a,b,c);}
  return out;}
/* how far a walk cycle carries the body: the planted foot's speed backward (the lowest vertex on each side, while it is down) */
function strideOf(kit,POS,ck){const c=kit.clips[ck],NV=kit.nv;let sum=0,n=0;
  for(const sd of [1,-1]){let ymin=1e9;const low=[];for(let f=0;f<c.n;f++){const o=(c.s+f)*NV*3;let b=-1,by=1e9;for(let j=0;j<NV;j++){const x=POS[o+j*3];if(x*sd<0.04)continue;const y=POS[o+j*3+1];if(y<by){by=y;b=j;}}low.push([b,by]);ymin=Math.min(ymin,by);}
    for(let f=0;f<c.n;f++){const [j,y]=low[f];if(y>ymin+0.015)continue;const z0=POS[(c.s+f)*NV*3+j*3+2],z1=POS[(c.s+(f+1)%c.n)*NV*3+j*3+2];const v=(z0-z1)*c.fps;if(v>0.2&&v<4){sum+=v;n++;}}}
  return n?sum/n:1.3;}/* metres per second at timeScale 1 */

// ---------------------------------------------------------------- the herd: one instanced draw per kit
const VAT_PARS=`attribute float aRole;attribute vec3 aCol;attribute vec4 aAnim;attribute vec3 aAnimB;attribute vec3 aPalA;attribute vec3 aPalB;
uniform highp sampler2D tVat;uniform int uNV;varying vec3 vPal;
#ifdef VAT_FACE
attribute vec3 aFace;varying vec3 vFace;varying float vSkin;
#endif
vec4 vatT(float f){int i=int(f+0.5)*uNV+gl_VertexID;return texelFetch(tVat,ivec2(i%${VW},i/${VW}),0);}
vec3 octD(float c){float i=floor(c+0.5);vec2 p=vec2(mod(i,45.0),floor(i/45.0))/44.0*2.0-1.0;float y=1.0-abs(p.x)-abs(p.y);if(y<0.0)p=(1.0-abs(p.yx))*vec2(p.x<0.0?-1.0:1.0,p.y<0.0?-1.0:1.0);return normalize(vec3(p.x,y,p.y));}
vec3 unpk(float c){vec3 s=vec3(floor(c/65536.0),mod(floor(c/256.0),256.0),mod(c,256.0))/255.0;return pow(s,vec3(2.2));}`;
/* the frame's texels, fetched once: position in xyz, the smooth normal in w (blended like the positions) */
const VAT_FETCH=`vec4 vt0=vatT(aAnim.x),vt1=vatT(aAnim.y),vt2=vt0,vt3=vt0;
#ifndef VAT_FLAP
if(aAnim.w>0.0){vt2=vatT(aAnimB.x);vt3=vatT(aAnimB.y);}
#endif
`;
const VAT_NRM=VAT_FETCH+`vec3 objectNormal=mix(octD(vt0.w),octD(vt1.w),aAnim.z);
if(aAnim.w>0.0)objectNormal=mix(objectNormal,mix(octD(vt2.w),octD(vt3.w),aAnimB.z),aAnim.w);
objectNormal=normalize(objectNormal);`;
const VAT_POS=`
#ifndef VAT_SMOOTH
${VAT_FETCH}
#endif
vec3 transformed=mix(vt0.xyz,vt1.xyz,aAnim.z);
#ifdef VAT_FLAP
{float ax=abs(transformed.x),k=smoothstep(0.05,0.3,ax/uSpan);float a=aAnim.w;transformed.y+=sin(a)*ax*k;transformed.x*=1.0-(1.0-cos(a))*k;}
#else
if(aAnim.w>0.0)transformed=mix(transformed,mix(vt2.xyz,vt3.xyz,aAnimB.z),aAnim.w);
#endif
`;
const VAT_COL=`{float r=aRole;vec3 c=aCol;if(r>0.5){c=r<1.5?unpk(aPalA.x):r<2.5?unpk(aPalA.y):r<3.5?unpk(aPalA.z):r<4.5?unpk(aPalB.x):r<5.5?unpk(aPalB.y):r<6.5?unpk(aPalB.z):r<7.5?unpk(aPalA.z)*0.62:r<8.5?unpk(aPalA.y)*0.6:r<9.5?mix(unpk(aPalA.x),unpk(aPalA.y),0.4):unpk(aPalA.x);
  if(r>9.5){float g=mod(floor(aPalB.x/8.0),4.0);if(g<0.5)c=mix(vec3(0.05,0.034,0.025),unpk(aPalB.z),0.3);else if(g<1.5&&mod(aPalB.x,8.0)<4.0)c=unpk(aPalB.x)*0.5+0.02;}}vPal=c;}
#ifdef VAT_FACE
vFace=aFace;vSkin=aRole>0.5&&aRole<1.5?1.0:0.0;
#endif
`;
/* the face, in face units (eye to eye = 1, from between the eyes), drawn on the smoothed face: two small round dark eyes set low and
   wide with a tiny soft light, a tiny nose, a small smile, the faintest rosy cheeks */
const VAT_FACEF=`
#ifdef VAT_FACE
if(vSkin>0.5&&vFace.z>-0.45&&vFace.z<1.1){vec2 q=vec2(abs(vFace.x),vFace.y);vec3 sk=diffuseColor.rgb;
  float dc=length((q-vec2(0.8,-0.6))*vec2(1.0,1.3));diffuseColor.rgb=mix(sk,sk*vec3(1.1,0.84,0.84),(1.0-smoothstep(0.04,0.28,dc))*0.4);
  if(vFace.z<0.7){
    float dn=length((q-vec2(0.0,-0.5))*vec2(1.0,1.35)),nw=max(fwidth(dn),0.006);diffuseColor.rgb=mix(diffuseColor.rgb,sk*vec3(0.8,0.64,0.6),(1.0-smoothstep(0.045-nw,0.045+nw,dn))*0.55);
    vec2 m=vFace.xy-vec2(0.0,-0.72);float dm=abs(length(m*vec2(1.0,1.15))-0.12),mw=max(fwidth(dm),0.005),ml=(1.0-smoothstep(0.02-mw,0.02+mw,dm))*smoothstep(-0.02,-0.06,m.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,sk*vec3(0.42,0.24,0.22),ml*0.85);
    float de=length((q-vec2(0.52,-0.2))*vec2(1.0,0.86)),ew=max(fwidth(de),0.006),e=1.0-smoothstep(0.1-ew,0.1+ew,de);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.05,0.038,0.034),e*0.96);
    float dh=length(q-vec2(0.52+0.03*sign(vFace.x),-0.2+0.035)),hl=1.0-smoothstep(0.022-ew,0.022+ew,dh);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.78,0.74,0.7),hl*e*0.8);}}
#endif
`;
/* (the shaders' text in the program key: a change to them is never served from the cache) */
const VH=(s=>{let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return h;})(VAT_PARS+VAT_NRM+VAT_POS+VAT_COL+VAT_FACEF);
function vatMat(kit,mask,plain=false){const smooth=!mask&&!plain&&kit.smooth&&!kit.spec.flap,face=!mask&&!plain&&kit.face;
  const m=mask?new THREE.MeshBasicMaterial({color:0xffffff,fog:false}):new THREE.MeshLambertMaterial({flatShading:!smooth,map:kit.tex||null});
  m.defines={};if(kit.spec.flap)m.defines.VAT_FLAP='';if(face)m.defines.VAT_FACE='';if(smooth)m.defines.VAT_SMOOTH='';
  m.onBeforeCompile=sh=>{sh.uniforms.tVat={value:kit.vt};sh.uniforms.uNV={value:kit.nv};if(!mask)Object.assign(sh.uniforms,FAIRLIT);sh.uniforms.uSpan={value:kit.spec.span||1};if(mask)sh.uniforms.uMode=FLATU.uMode;
    let vs=sh.vertexShader.replace('#include <begin_vertex>',VAT_POS+VAT_COL);if(smooth)vs=vs.replace('#include <beginnormal_vertex>',VAT_NRM);
    /* (2026-12-24, the carnival) people stand in the light of the fair's bulbs: the picture of it on the ground (carnlights.js), a little less the higher up; off elsewhere (uFair 0) */
    if(!mask)vs=vs.replace('#include <project_vertex>','#include <project_vertex>\n{vec4 q=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvFair=(modelMatrix*q).xyz;}');
    sh.vertexShader=VAT_PARS+'\nuniform float uSpan;\n'+(mask?'':'varying vec3 vFair;\n')+vs;
    sh.fragmentShader='varying vec3 vPal;\n'+(mask?'uniform vec4 uMode;\n':'')+(face?'varying vec3 vFace;varying float vSkin;\n':'')+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+(mask?'if(uMode.z>0.75)diffuseColor.rgb=vec3(1.,0.,1.-smoothstep(0.05,0.12,dot(vPal,vec3(0.333))));':'diffuseColor.rgb*=vPal;'+VAT_FACEF));
    if(!mask)sh.fragmentShader=FAIRGL.pars+sh.fragmentShader.replace('#include <emissivemap_fragment>',FAIRGL.add);};/* (2026-12-14, the owner: people and animals white in Nuit claire by day and by night: the 3D ones (the leashed dogs, the birds, the horses) drawn red into the mask, white all over, only their darkest parts ink (the compositor, core.js), never read off how dark the night left them) */
  m.customProgramCacheKey=()=>'vat4'+VH+(mask?'m':'')+(kit.tex?'t':'')+(smooth?'s':'')+(face?'f':'')+(kit.spec.flap?'w':'');return m;}
export class Herd{
  constructor(kit,cap,{lod=false,fig=true}={}){this.kit=kit;this.cap=cap;this.n=0;this.own=[];
    const g=new THREE.BufferGeometry();for(const k of ['position','aRole','aCol','uv','aFace'])if(kit.geo.attributes[k])g.setAttribute(k,kit.geo.attributes[k]);g.setIndex(lod===2?kit.lod2:lod?kit.lod:kit.geo.index);
    const ia=(n)=>new THREE.InstancedBufferAttribute(new Float32Array(cap*n),n).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aAnim',this.aA=ia(4));g.setAttribute('aAnimB',this.aB=ia(3));g.setAttribute('aPalA',this.pA=ia(3));g.setAttribute('aPalB',this.pB=ia(3));
    this.mesh=new THREE.InstancedMesh(g,vatMat(kit,false,/[?&]plainpeople/.test(location.search)),cap);this.mesh.count=0;this.mesh.visible=false;this.mesh.frustumCulled=false;this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.grp=new THREE.Group();this.grp.add(this.mesh);scene.add(this.grp);/* (nested: the camera's collision grid leaves moving things alone) */
    // the figure mask (the outlined, flat-white styles) draws with one material for everything: a stand-in that, in that pass
    // only, draws this herd again with the same animation, so the white figures move with the real ones
    this.maskMat=vatMat(kit,true);if(fig){const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));pg.setDrawRange(0,0);
      this.proxy=new THREE.Mesh(pg,new THREE.MeshBasicMaterial());this.proxy.frustumCulled=false;const me=this.mesh;
      this.proxy.onBeforeRender=(r,s,cam)=>{if(!s.overrideMaterial||!me.count||!me.visible||!this.grp.visible)return;this.maskMat=maskFresh(r,this.maskMat);me.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse,me.matrixWorld);me.normalMatrix.getNormalMatrix(me.modelViewMatrix);r.renderBufferDirect(cam,s,me.geometry,this.maskMat,me,null);};
      this.proxy.layers.set(1);/* (only the mask pass, which draws layer 1, needs it: in the main pass it was an empty draw call per herd) */this.grp.add(this.proxy);}
    this.dirty=false;this.atts=[this.mesh.instanceMatrix,this.aA,this.aB,this.pA,this.pB];}
  /* a slot for an owner (an object that keeps its .slot), -1 when full; freeing moves the last one into the hole */
  alloc(o){if(this.n>=this.cap)return -1;const i=this.n++;this.own[i]=o;this.mesh.count=this.n;this.mesh.visible=true;return i;}
  free(i){const l=--this.n;if(i!==l){const o=this.own[l];this.own[i]=o;o.slot=i;for(const a of [this.mesh.instanceMatrix,this.aA,this.aB,this.pA,this.pB]){const s=a.itemSize;a.array.copyWithin(i*s,l*s,l*s+s);}}this.own[l]=null;this.mesh.count=this.n;this.mesh.visible=this.n>0;/* (an empty herd costs no draw call) */this.dirty=true;}
  /* where: position, yaw, uniform scale (and an optional lean: pitch forward, roll) */
  place(i,x,y,z,yaw,s=1,pitch=0,roll=0){const e=this.mesh.instanceMatrix.array,o=i*16;
    if(!pitch&&!roll){const c=Math.cos(yaw)*s,n=Math.sin(yaw)*s;e[o]=c;e[o+1]=0;e[o+2]=-n;e[o+3]=0;e[o+4]=0;e[o+5]=s;e[o+6]=0;e[o+7]=0;e[o+8]=n;e[o+9]=0;e[o+10]=c;e[o+11]=0;e[o+12]=x;e[o+13]=y;e[o+14]=z;e[o+15]=1;}
    else{_m.makeRotationFromEuler(_eu.set(pitch,yaw,roll,'YXZ')).scale(_v.set(s,s,s)).setPosition(x,y,z);_m.toArray(e,o);}this.dirty=true;}
  /* what: clip and time (seconds), optionally blended toward a second clip by w; flap angle for the still birds */
  anim(i,ck,t,ck2,t2,w){const K=this.kit,a=this.aA.array,o=i*4;frameAt(clipOf(K,ck),t,a,o);a[o+3]=w||0;
    if(w>0){frameAt(clipOf(K,ck2),t2,_fb,0);const b=this.aB.array;b[i*3]=_fb[0];b[i*3+1]=_fb[1];b[i*3+2]=_fb[2];}this.dirty=true;}
  flap(i,ang){this.aA.array[i*4]=0;this.aA.array[i*4+1]=0;this.aA.array[i*4+2]=0;this.aA.array[i*4+3]=ang;this.dirty=true;}
  /* who: a look ({a:[skin,hair,top],b:[layer,bottom,shoes]} as packed colours) */
  dress(i,L){const a=this.pA.array,b=this.pB.array;a.set(L.a,i*3);b.set(L.b,i*3);this.dirty=true;}
  flush(){if(!this.dirty)return;this.dirty=false;for(const a of this.atts){a.clearUpdateRanges();a.addUpdateRange(0,Math.max(1,this.n)*a.itemSize);a.needsUpdate=true;}}/* (only the live instances go up, not the whole capacity) */
  /* a tracked bone (a hand, the head) of instance i, in the world: the clip's frames blended as the shader does */
  track(i,ti,out){const K=this.kit,a=this.aA.array,o=i*4,T=K.trk,tn=K.tn,A=(a[o]*tn+ti)*3,B=(a[o+1]*tn+ti)*3,f=a[o+2],w=a[o+3];
    _v.set(T[A]+(T[B]-T[A])*f,T[A+1]+(T[B+1]-T[A+1])*f,T[A+2]+(T[B+2]-T[A+2])*f);
    if(w>0&&!K.spec.flap){/* mid-blend from the clip before (as the shader mixes it): the prop follows the hand through the change, not the new clip's */
      const b=this.aB.array,C=(b[i*3]*tn+ti)*3,D=(b[i*3+1]*tn+ti)*3,g=b[i*3+2];_v2.set(T[C]+(T[D]-T[C])*g,T[C+1]+(T[D+1]-T[C+1])*g,T[C+2]+(T[D+2]-T[C+2])*g);_v.lerp(_v2,w);}_m.fromArray(this.mesh.instanceMatrix.array,i*16);return out.copy(_v).applyMatrix4(_m);}
}
const _eu=new THREE.Euler(),_fb=[0,0,0];
/* a clip a kit lacks falls back to its nearest cousin (the Ultimate pack has no clapping or sitting; still kits have one frame) */
export const FALL={dance:'clap',sitG:'sit',hang:'up',present:'wave',poi:'juggle',runBall:'run',clap:'idle',sit:'idle',up:'wave',pump:'idle',lift:'idlePhone',walkLeash:'walk',walkBag:'walk',walkPockets:'walk',walkLook:'walk',idleCup:'idle',idleUmb:'idle',idlePhone:'idle',idlePockets:'idle',look:'idle2',wave:'idle',talk:'idle',idle2:'idle',run:'walk',peck:'idle',hop:'walk',bob:'idle',eat:'idle',sniff:'idle',gallop:'walk',trot:'walk',low:'idle',
  gtr:'idle',gtrS:'sit',bass:'idle',bassL:'idle',violin:'idle',sax:'idle',trumpet:'idle',ubass:'idle',juggle:'idle',balloon:'idle',dj:'idle',paintS:'idle',accordion:'sit',piano:'sit',drum:'sit',djembe:'sit',paint:'sit',reins:'sit',book:'sit'};
Object.assign(FALL,LIFE_FALL);/* (the small acts, npclife.js) */
/* (2026-12-01) npclife.js: LIFE.fn(body, clip, dt) gives the clip actually played (a seated or standing body's small movements, a reaction to Miko) */
export const LIFE={fn:null};
function clipOf(K,c){let q=K.clips[c];while(!q&&c){c=FALL[c];q=c&&K.clips[c];}return q||K.clips.idle||K.clips.still;}
export function hasClip(K,c){return !!K.clips[c];}
/* a tracked bone in a clip's first frame, in the model's own space (metres, facing +z): where a seated clip's hips are, say */
export function boneAt(K,c,ti,out){const q=clipOf(K,c),o=(q.s*K.tn+ti)*3;return out.set(K.trk[o],K.trk[o+1],K.trk[o+2]);}
export function frameAt(c,t,out,o){let f=t*c.fps;f%=c.n;if(f<0)f+=c.n;const a=Math.floor(f),b=(a+1)%c.n;out[o]=c.s+a;out[o+1]=c.s+b;out[o+2]=f-a;}

// ---------------------------------------------------------------- loading: after the world is up, one model at a time
const loader=new GLTFLoader();
const pend={};let KQ=Promise.resolve();
export function kit(name){if(PEOPLE.kits[name])return Promise.resolve(PEOPLE.kits[name]);if(pend[name])return pend[name];const sp=SPECS[name];
  if(FLAT)return pend[name]=buildFlat(ARM,IK,FALL).then(()=>{for(const k in FKITS)if(!PEOPLE.kits[k])PEOPLE.kits[k]=FKITS[k];return PEOPLE.kits[name]||null;});
  /* one body type at a time: each bake holds tens of MB of frames while it runs, and twenty of them interleaving (they yield every frame) made the
     load's heap peak; queued, only one set of working arrays is alive at once */
  return pend[name]=(KQ=KQ.catch(()=>{}).then(()=>loader.loadAsync('assets/'+sp.f)).then(gl=>buildKit(name,sp,gl))).then(k=>{PEOPLE.kits[name]=k;console.info('[people]',name,k.nv,'verts',k.tri,'tris (far',k.lod.length/3+')',k.nf,'frames',k.stride?'stride '+k.stride.toFixed(2)+' m/s':'');return k;})
    .catch(e=>{console.warn('[people] could not build',name,e);return null;});}
export async function loadKits(names){const t0=performance.now();const out=[];for(const n of names)out.push(await kit(n));PEOPLE.ms+=performance.now()-t0;return out;}

// ---------------------------------------------------------------- looks: a Montréal autumn night (wool, camel, denim, a dark red scarf)
/* colours packed as plain integers 0xRRGGBB (sRGB); the shader unpacks them */
export const SKIN=[0xf5dac6,0xebc4a6,0xdaaa84,0xbf8c64,0x9c6848,0x774e37,0x58392a];/* (a touch warmer and rosier) */
export const HAIR=[0x1a1410,0x261a12,0x36261a,0x4e3422,0x66462a,0x84603a,0xb08c5e,0x7a3620,0x9a948c,0xd2ccc2];
/* softer, warmer: the autumn wardrobe lifted a shade, oatmeal, camel, rust, mustard, dusty rose and peach; no hard blacks (an espresso
   instead). (Greens kept to loden and olive: BIOLUMINESCENT lights up anything greener than that, like the trees) */
const T={camel:0xb88a5e,charcoal:0x4a4644,navy:0x34405e,burgundy:0x7a2e36,forest:0x55553c,rust:0xae5a36,mustard:0xc79a40,olive:0x6c6844,slate:0x5e6e84,oat:0xcbb998,black:0x302926,denim:0x52688a,plum:0x6a4262,brick:0x96462f,teal:0x3a6266,cream:0xe4d9c4,marl:0x8c8a88,tan:0xa47c54,ink:0x383e50,
  rose:0xc48a84,peach:0xd8a07c,butter:0xdcc278,sky:0x7f9cba,lilac:0x9a88aa,terra:0xb4644a};
const Lr={cream:0xf0e6d2,ivory:0xf6f1e6,mustard:0xd8a842,rust:0xb85a30,oxblood:0x86323a,grey:0xa6a4a0,tartan:0xa83c36,forest:0x6a6a48,navy:0x3c4a6a,white:0xf3f0e8,camel:0xc89a68,denim:0x7a92b4,rose:0xe2a4a0,peach:0xf0bc94,butter:0xecd690};
const B={dkdenim:0x36425c,black:0x2e2a2c,charcoal:0x484648,cord:0x6c4c34,khaki:0x9c8c6a,grey:0x6e6e72,denim:0x506892,olive:0x5e5c42,navy:0x30384f,stone:0xcfc3aa,rust:0x8c4c32};
const F={black:0x2c2826,brown:0x5c3c28,tan:0x9c6c42,white:0xeee9e0,oxblood:0x6c2a2e,grey:0x747272,red:0xae3c32,mustard:0xc89a36};
/* outfits put together by hand: [top, layer, bottoms, shoes] */
const OUTFITS=[['camel','cream','dkdenim','brown'],['charcoal','oxblood','black','black'],['navy','mustard','khaki','tan'],['burgundy','grey','charcoal','brown'],['forest','cream','denim','white'],
  ['oat','navy','black','black'],['rust','ivory','dkdenim','brown'],['black','tartan','dkdenim','oxblood'],['olive','rust','denim','tan'],['slate','cream','charcoal','white'],['denim','white','khaki','white'],
  ['plum','grey','black','black'],['brick','navy','dkdenim','brown'],['teal','mustard','charcoal','black'],['marl','forest','dkdenim','white'],['cream','camel','cord','brown'],['tan','oxblood','dkdenim','brown'],
  ['ink','camel','grey','black'],['oat','rose','dkdenim','white'],['charcoal','rust','navy','brown'],['camel','denim','black','red'],['navy','white','stone','white'],['forest','mustard','cord','brown'],['burgundy','cream','dkdenim','black'],
  ['rose','cream','dkdenim','white'],['peach','ivory','denim','tan'],['butter','navy','dkdenim','white'],['sky','cream','stone','brown'],['lilac','grey','charcoal','white'],['terra','butter','denim','brown'],
  ['cream','rust','navy','mustard'],['mustard','denim','dkdenim','brown'],['rose','oxblood','charcoal','black'],['sky','peach','khaki','white']];
/* dresses and suits keep to the deeper colours */
const DRESS=['burgundy','navy','rust','plum','teal','rose','mustard','slate','terra'],SUIT=['charcoal','navy','tan','slate','camel','ink'];
const jit=(h,r,k=0.07)=>{_c.setHex(h);const hsl={};_c.getHSL(hsl);_c.setHSL((hsl.h+(r()-0.5)*0.02+1)%1,Math.min(1,hsl.s*(1+(r()-0.5)*k*2)),Math.min(0.95,hsl.l*(1+(r()-0.5)*k*2)));return _c.getHex();};
/* a look for one person, from a seeded random: their skin and hair, an outfit (dress or suit by kit), small shade jitter */
export function lookFor(kitName,r,age=r()){const o=OUTFITS[Math.floor(r()*OUTFITS.length)];let top=T[o[0]],layer=Lr[o[1]],bot=B[o[2]],shoe=F[o[3]];
  if(kitName==='dress'){top=T[DRESS[Math.floor(r()*DRESS.length)]];}if(kitName==='suit'){top=T[SUIT[Math.floor(r()*SUIT.length)]];bot=top;shoe=r()<0.7?F.black:F.brown;layer=r()<0.5?Lr.oxblood:r()<0.5?Lr.navy:Lr.grey;}
  const skin=SKIN[Math.floor(r()*SKIN.length)];let hair=HAIR[Math.floor(r()*8)];if(age>0.82)hair=HAIR[8+Math.floor(r()*2)];if(skin===SKIN[5]||skin===SKIN[6])hair=HAIR[Math.floor(r()*3)];
  return {a:[jit(skin,r,0.03),jit(hair,r),jit(top,r)],b:[jit(layer,r),jit(bot,r),jit(shoe,r)],top,layer};}
export function seeded(s){let a=(s*2654435761)>>>0||1;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}

// ---------------------------------------------------------------- bodies: one person (or animal) drawn by a herd
/* who walks the town: mostly the light Modular people, now and then one of the richer Ultimate ones */
const KW=[['man',26],['suit',12],['woman',22],['casual',20],['dress',10],['hoodie',2.2],['business',1.6],['casual2',1.8],['punk',0.7],['worker',1],['womanA',1.3],['womanB',1.3]];
export const HUMANS=KW.map(k=>k[0]);
export function pickKit(r,ult=1){let t=0;for(const [k,w] of KW)t+=SPECS[k].ult?w*ult:w;let u=r()*t;for(const [k,w] of KW){u-=SPECS[k].ult?w*ult:w;if(u<=0)return k;}return 'man';}
const HERD={},CAP={man:700,suit:500,woman:650,casual:600,dress:450,pigeon:120,rat:80,raccoon:24,shiba:24,gull:40,gullFly:80,squirrel:40,duck:40,horse:16};
/* a kit's herd, near (every triangle) or far (the clustered index); null until its model is baked */
export function herdFor(n,far=false,set=''){const key=n+(far===2?'~~':far?'~':'')+set;let h=HERD[key];if(h)return h;const K=PEOPLE.kits[n];if(!K)return null;
  return HERD[key]=addHerd(new Herd(K,set?1300:CAP[n]||90,{lod:far,fig:!set}));}/* (a set of its own: the festival crowd, kept out of the figure mask as it always was) */
export const SHOWN=new Set();
const P2C={cup:'Cup',phone:'Phone',umb:'Umb',bag:'Bag',leash:'Leash',pockets:'Pockets'};
const NEAR=10,NEAR2=12,FAR2=40,FAR2B=46;/* metres from the camera: full mesh inside, the clustered one beyond (side by side at 4 m they're hard to tell apart) */
export class Body{
  constructor(r,o={}){this.kit=o.kit||pickKit(r,o.ult??1);this.look=o.look||lookFor(this.kit,r,o.age);this.s=(o.s||1)*(0.95+r()*0.09);
    this.prop=o.prop!==undefined?o.prop:null;this.umbP=r()<0.6;this.scarf=o.scarf!==undefined?o.scarf:(!SPECS[this.kit].ult&&r()<0.42);
    this.inst=o.inst||null;/* (a performer's instrument: drawn by the hook performers.js sets, from the hands) */this.set=o.set||'';
    const sp=SPECS[this.kit]||{};if(sp.h&&!sp.quad){/* gloves ride bits 3-4 of the layer colour (the shader's role 10): 0 leather, 1 knit (half of them), else bare;
      players bare-handed, a coachman always gloved. A hat for some (never the performers: theirs are their own), from the bottoms' bits */
      const gl=o.glove??(o.inst?false:null),b0=this.look.b[0];if(gl!==null)this.look={...this.look,b:[(b0&~24)|(gl?0:16),this.look.b[1],this.look.b[2]]};
      const hb=(this.look.b[1]>>2)&15,men=this.kit==='man'||this.kit==='suit';this.cap=o.inst||sp.ult?0:men?(hb<3?1:hb<6?2:0):(hb<2?1:hb<4?3:0);
      this.hair=this.kit==='woman'?(hb&1?4:hb&2?5:6):0;}this.slot=-1;this.h=null;this.c='idle';this.t=r()*8;this.pc='idle';this.pt=0;this.w=0;this.rate=1;this.far=false;this.yaw=0;this.lod=o.lod!==false;}
  get ready(){return !!PEOPLE.kits[this.kit];}
  propNow(){return this.umbP&&S.weather==='rain'&&(!this.prop||this.prop==='pockets')?'umb':this.prop;}
  /* the clip for a base action, with the arms of whatever they carry */
  v(base){const p=this.propNow();return p&&(base==='walk'||base==='idle')?base+P2C[p]:base;}
  play(c,dt,rate=1,reset=false){if(LIFE.fn)c=LIFE.fn(this,c,dt);if(c!==this.c){this.pc=this.c;this.pt=this.t;this.prate=this.rate;this.w=this.pl?1:0;/* (the very first clip shows at once: no fade in from the idle it never stood in, which in frozen time never ended, seated people left standing by their chairs) */this.c=c;if(reset)this.t=0;}this.pl=1;
    this.rate=rate;this.t+=dt*rate;if(this.w>0){this.pt+=dt*(this.prate||1);this.w=Math.max(0,this.w-dt/0.35);}}
  /* drawn this frame at x,y,z facing yaw; cd = distance to the camera (picks the near or far mesh); false if it can't be yet */
  show(x,y,z,yaw,cd=0,pitch=0,roll=0){if(this.yo)yaw+=this.yo;/* (turned to Miko a moment: npclife.js) */if(FLAT){if(this.slot<0){const K=PEOPLE.kits[this.kit];if(!K||!K.flat)return false;const i=flatAlloc(this);if(i<0)return false;this.slot=i;this.h=K.hh;SHOWN.add(this);}
      this.yaw=yaw;this.cd=cd;this.px=x;this.py=y;this.pz=z;this.pp=pitch;this.pr=roll;
      /* (2026-12-29, at 60: past 24 m a step is drawn thirty times a second, each keeps the last one in between) */
      {const n=performance.now();if(cd>24&&!S.noTurns&&this._pd&&this._c2===this.c&&n-this._t2<21)return true;this._t2=n;this._c2=this.c;}
      if(!atLens(this,x,y,z))this.py=y-=400;/* (they and whatever they carry, far below the street) */flatPut(this,x,y,z,yaw,pitch,roll);return true;}
    const far=!this.lod?false:cd>(this.far===2?FAR2:FAR2B)?2:cd>(this.far?NEAR:NEAR2)?1:false;if(this.slot>=0&&far!==this.far)this.hide();this.far=far;
    if(this.slot<0){const h=herdFor(this.kit,far,this.set);if(!h)return false;const i=h.alloc(this);if(i<0)return false;this.h=h;this.slot=i;h.dress(i,this.look);SHOWN.add(this);}
    this.yaw=yaw;this.cd=cd;this.px=x;this.py=y;this.pz=z;this.h.place(this.slot,x,y,z,yaw,this.s,pitch,roll);if(this.h.kit.spec.flap)this.h.flap(this.slot,this.fa||0);else this.h.anim(this.slot,this.c,this.t,this.pc,this.pt,this.w);return true;}
  hide(){this._hid=performance.now();if(this.slot>=0){if(FLAT)flatFree(this);else this.h.free(this.slot);this.slot=-1;this.h=null;SHOWN.delete(this);}}
  hand(k,out){return FLAT?flatTrack(this,k,out):this.h.track(this.slot,k,out);}
}

// ---------------------------------------------------------------- props: a few simple meshes each, drawn instanced
export function bake(parts){/* [geometry, matrix, colour] → one non-indexed geometry with vertex colours */let n=0;const gs=parts.map(([g,m,c])=>{const q=(g.index?g.toNonIndexed():g.clone()).applyMatrix4(m);n+=q.attributes.position.count;return [q,c];});
  const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3);let o=0;for(const [q,c] of gs){_c.setHex(c);const k=q.attributes.position.count;P.set(q.attributes.position.array,o*3);N.set(q.attributes.normal.array,o*3);for(let i=0;i<k;i++)C.set([_c.r,_c.g,_c.b],(o+i)*3);o+=k;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));return g;}
export const M4=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz));
const PROPG=new THREE.Group();scene.add(PROPG);
export class PropSet{constructor(geo,mat,cap){this.m=new THREE.InstancedMesh(geo,mat,cap);this.m.count=0;this.m.frustumCulled=false;this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.m.setColorAt(0,_c.setHex(0xffffff));this.n=0;this.cap=cap;PROPG.add(this.m);}
  addM(m,col=0xffffff){if(this.n>=this.cap)return;this.m.setMatrixAt(this.n,m);this.m.setColorAt(this.n,_c.setHex(col));this.n++;}
  add(x,y,z,yaw,pitch=0,roll=0,s=1,col=0xffffff){if(this.n>=this.cap)return;_m.makeRotationFromEuler(_eu.set(pitch,yaw,roll,'YXZ')).scale(_v.set(s,s,s)).setPosition(x,y,z);this.m.setMatrixAt(this.n,_m);this.m.setColorAt(this.n,_c.setHex(col));this.n++;}
  end(){this.m.count=this.n;this.m.visible=this.n>0;for(const a of [this.m.instanceMatrix,this.m.instanceColor])if(a&&this.n){a.clearUpdateRanges();a.addUpdateRange(0,this.n*a.itemSize);a.needsUpdate=true;}this.n=0;}}/* (only the live instances go up) */
const LM=()=>new THREE.MeshLambertMaterial({vertexColors:true});
const CYL=new THREE.CylinderGeometry(1,1,1,10),BOX=new THREE.BoxGeometry(1,1,1);
const PR={
  cup:new PropSet(bake([[CYL,M4(0,0.045,0,0,0,0,0.034,0.1,0.034),0xf2efe8],[CYL,M4(0,0.04,0,0,0,0,0.037,0.042,0.037),0x9a6a3e],[CYL,M4(0,0.1,0,0,0,0,0.038,0.012,0.038),0xe8e4dc]]),LM(),120),/* a paper cup, its kraft sleeve, the lid */
  phone:new PropSet(bake([[BOX,M4(0,0,0,0,0,0,0.072,0.008,0.15),0x141418]]),LM(),120),
  screen:new PropSet(new THREE.PlaneGeometry(0.062,0.13).rotateX(-Math.PI/2).translate(0,0.0045,0),new THREE.MeshBasicMaterial({color:new THREE.Color(0.75,0.88,1.3),toneMapped:false}),120),/* its glow at night */
  umb:new PropSet(bake([[new THREE.ConeGeometry(0.56,0.24,10,1,true),M4(0,0.82,0),0xffffff],[CYL,M4(0,0.38,0,0,0,0,0.008,0.9,0.008),0x1a1a1a],[new THREE.TorusGeometry(0.03,0.008,4,8,Math.PI),M4(0.03,-0.07,0,0,0,Math.PI),0x2a1a12]]),new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),120),
  bag:new PropSet(bake([[BOX,M4(0,-0.2,0.02,0,0,0,0.07,0.33,0.31),0xffffff],[new THREE.TorusGeometry(0.07,0.008,4,10,Math.PI),M4(0,-0.04,0.02,0,Math.PI/2,0),0xffffff]]),LM(),120),/* a canvas tote, its strap in the hand */
  scarf:new PropSet(bake([[new THREE.TorusGeometry(0.07,0.032,6,12),M4(0,0,0.0,Math.PI/2+0.25,0,0,1,1.15,1),0xffffff],[BOX,M4(0.045,-0.13,0.06,0.15,0,0.12,0.075,0.24,0.025),0xffffff]]),LM(),360),/* wound twice, one end hanging */
};
/* (2026-12-21, the owner: "dont make NPCS walk through the buildings, more animations") a baby's stroller pushed ahead of a walker (the cartPush and
   cartIdle clips' hands on its bar): the pram in the instance's colour, the hood, the bar, four small wheels; origin on the ground under it, its
   bar 0.5 m back at hand height. One draw for the town, the flat set's walkers (society.js, npclife.js) add theirs each frame */
export const STROLLER=new PropSet(bake([[BOX,M4(0,0.56,0.02,0,0,0,0.4,0.28,0.56),0xffffff],[BOX,M4(0,0.43,0.02,0,0,0,0.36,0.04,0.5),0xd8d8d8],
  [new THREE.SphereGeometry(0.25,10,6,0,Math.PI*2,0,Math.PI/2),M4(0,0.68,-0.1,0,0,0,0.86,0.9,0.9),0xe8e8e8],
  [BOX,M4(0.17,0.78,-0.36,-0.55,0,0,0.025,0.5,0.025),0x2a2a2a],[BOX,M4(-0.17,0.78,-0.36,-0.55,0,0,0.025,0.5,0.025),0x2a2a2a],[BOX,M4(0,0.99,-0.5,0,0,0,0.42,0.035,0.035),0x1a1a1a],
  [BOX,M4(0.17,0.27,0.18,0.35,0,0,0.02,0.34,0.02),0x2a2a2a],[BOX,M4(-0.17,0.27,0.18,0.35,0,0,0.02,0.34,0.02),0x2a2a2a],[BOX,M4(0.17,0.27,-0.14,-0.35,0,0,0.02,0.34,0.02),0x2a2a2a],[BOX,M4(-0.17,0.27,-0.14,-0.35,0,0,0.02,0.34,0.02),0x2a2a2a],
  ...[[0.19,0.27],[-0.19,0.27],[0.19,-0.24],[-0.19,-0.24]].map(([x,z])=>[CYL,M4(x,0.09,z,0,0,Math.PI/2,0.09,0.035,0.09),0x161616])]),LM(),40);
export const STROLLC=[0x2a3448,0x4a2a34,0x3a4a3a,0x5a5a62,0x8a6a4a,0x1e1e22,0x7a8aa0];
/* hats and hair, in head units (the head's half width 1; origin on the crown, over the puffed hair; +z ahead): these big heads run
   deep, the skull's centre 1.5 down and half a unit back. A knit tuque with its turned-up brim and pompom, a tweed flat cap, a beret
   worn to one side; hair for the cropped Woman (a pixie that read as a bald nape): a bob to the jaw, a bun, a ponytail */
const SPHU=(r,t)=>new THREE.SphereGeometry(r,14,7,0,Math.PI*2,0,t),HSH=t=>new THREE.SphereGeometry(1,16,9,Math.PI/2+1.2,Math.PI*2-2.4,0,t);/* (a shell open at the face) */
const MM=(a,b)=>a.clone().multiply(b),TQ=M4(0,-1.32,-0.52,-0.07,0,0),CP=M4(0,-1.0,-0.45,0.06,0,0),BR=M4(0.12,-0.3,-0.5,-0.12,0,-0.2),HS=M4(0,-1.5,-0.55);
const HAT={1:new PropSet(bake([[SPHU(1,1.47),MM(TQ,M4(0,0,0,0,0,0,1.38,1.68,1.64)),0xffffff],[new THREE.TorusGeometry(1,0.055,5,20),MM(TQ,M4(0,0.17,0,Math.PI/2,0,0,1.39,1.65,3.2)),0xe6e6e6],[new THREE.SphereGeometry(1,8,6),MM(TQ,M4(0,1.84,-0.1,0,0,0,0.26,0.26,0.26)),0xf2f2f2]]),LM(),420),
  2:new PropSet(bake([[SPHU(1,1.25),MM(CP,M4(0,0,0,0,0,0,1.45,1.05,1.7)),0xffffff],[new THREE.CylinderGeometry(1,1,0.05,14,1,false,-Math.PI/2,Math.PI),MM(CP,M4(0,0.3,1.45,0.25,0,0,1.0,1,0.62)),0xd8d8d8]]),LM(),420),
  3:new PropSet(bake([[new THREE.SphereGeometry(1,14,7),MM(BR,M4(0,0,0,0,0,0,1.55,0.4,1.72)),0xffffff],[new THREE.CylinderGeometry(0.06,0.06,0.12,5),MM(BR,M4(0,0.44,0)),0xe0e0e0]]),LM(),260),
  4:new PropSet(bake([[HSH(2.2),MM(HS,M4(0,0,0,0,0,0,1.4,1.56,1.72)),0xffffff]]),LM(),300),
  5:new PropSet(bake([[HSH(1.75),MM(HS,M4(0,0,0,0,0,0,1.4,1.56,1.72)),0xffffff],[new THREE.SphereGeometry(0.5,10,7),M4(0,-0.95,-2.2),0xffffff]]),LM(),200),
  6:new PropSet(bake([[HSH(1.75),MM(HS,M4(0,0,0,0,0,0,1.4,1.56,1.72)),0xffffff],[new THREE.SphereGeometry(0.25,8,6),M4(0,-1.55,-2.3),0xffffff],[new THREE.SphereGeometry(1,10,8),M4(0,-2.35,-2.42,0.2,0,0,0.36,0.95,0.32),0xffffff]]),LM(),200)};
const CAPC=[0x5e5a52,0x4a4038,0x6a6458,0x3a3e48,0x7a6a52],BERC=[0x22222a,0x6a2230,0x2e3448,0xa0784e,0x3a2a2a];
const _n=new THREE.Vector3();
const UMB=[0x15151a,0x1d2433,0x4a1820,0x2a3a2c,0x3a2c40,0x1a1a1a,0x6a5a3a,0x8a1c22],BAG=[0xd2c6a8,0x1c1c1e,0x2a3346,0xb08a3e,0xe6e0d2,0x5a4a3a];
const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_ux=new THREE.Vector3(),_uy=new THREE.Vector3(),_uz=new THREE.Vector3(),_us=new THREE.Vector3(),_um=new THREE.Matrix4();
/* is the hand posed for the prop it carries? An umbrella only in the clips that hold one up (anywhere else its shaft runs down
   through the body: a busker strumming, a coachman at the reins, a dancer in the rain); a cup, phone or bag in its own clips and
   the calm ones (standing, walking, seated), never flung about by a clap, a wave, a run or an instrument. The clip must be the
   kit's own for an umbrella, not a fallback (a kit without the arm would hold it from a lowered hand) */
const CALM=new Set(['idle','idle2','walk','sit','sitG','talk']);
function holds(b,K,p){const c=b.c;if(p==='leash')return true;/* (a lead, just a line to the dog: never let go) */if(p==='umb')return !!K.clips[c]&&c.endsWith('Umb');return c.endsWith(P2C[p])||(CALM.has(c)&&!(p==='bag'&&c.startsWith('sit')));}/* (a tote hangs from the hand: seated, it would hang through the thighs) */
/* every frame: the props of everyone drawn, from their tracked hands and neck; then the herds go up to the GPU */
export function updateBodies(){
  for(const b of SHOWN){if(!b.h)continue;const K=b.h.kit;if(b.inst&&HOOK.inst)HOOK.inst(b);if(K.tn<6)continue;let p=b.propNow();const y=b.yaw,hs=b.s;
    if(FLAT){/* (flat: hats, hair, cups, phones, bags and umbrellas are in the picture; only the lead is a line) */if(p==='leash'&&b.leash&&b.leash.slot>=0){b.hand((b.leash.px-b.px)*Math.cos(y)-(b.leash.pz-b.pz)*Math.sin(y)>0.15?1:0,_a);b.leash.hand(1,_b);_b.y+=0.04;for(let k=0;k<6;k++)LEASH.seg(_a,_b,k/6,(k+1)/6);}continue;}
    if((b.cap||b.hair)&&b.cd<70&&K.tn>8&&K.hr){b.hand(8,_a);b.hand(7,_b);_n.copy(_b).sub(_a).normalize();const fx=Math.sin(y),fz=Math.cos(y),pi=Math.atan2(_n.x*fx+_n.z*fz,_n.y),ro=-Math.atan2(_n.x*fz-_n.z*fx,_n.y);/* (tilted with the head: the crown from straight below it; over the puffed hair) */
      _b.addScaledVector(_n,2*CUTE.puff*hs);if(b.hair)HAT[b.hair].add(_b.x,_b.y,_b.z,y,pi,ro,K.hr*hs*1.1,b.look.a[1]);if(b.cap)HAT[b.cap].add(_b.x,_b.y,_b.z,y,pi,ro,K.hr*hs*1.1,b.cap===1?b.look.b[0]:b.cap===2?CAPC[(b.look.a[2]>>5)%CAPC.length]:BERC[(b.look.a[2]>>5)%BERC.length]);}
    if(b.cd>40&&p!=='umb')continue;/* (cups, phones, scarves only near enough to see; umbrellas from afar) */
    if(p&&!holds(b,K,p))p=null;/* (a hand busy with something else, or a clip that never posed that arm: nothing in it) */
    if(p==='cup'){b.hand(0,_a);PR.cup.add(_a.x,_a.y-0.03*hs,_a.z,y,0,0,hs);}
    else if(p==='phone'){b.hand(0,_a);if(b.c==='walkPhone')_a.y+=0.03*hs;else{b.hand(1,_b);_a.add(_b).multiplyScalar(0.5);}/* (one hand on the move, both standing) */PR.phone.add(_a.x,_a.y+0.02,_a.z,y,-0.9,0,hs);PR.screen.add(_a.x,_a.y+0.02,_a.z,y,-0.9,0,hs);}
    else if(p==='umb'){/* the shaft from the hand up to a point over the crown, so the canopy is over the head and the shaft clear of the face */
      b.hand(0,_a);if(K.tn>8)b.hand(7,_b);else{b.hand(2,_b);_b.y+=0.25*hs;}_b.x+=Math.sin(y)*0.04*hs;_b.z+=Math.cos(y)*0.04*hs;_b.y+=0.28*hs;
      _uy.copy(_b).sub(_a);if(_uy.lengthSq()<1e-6)_uy.set(0,1,0);_uy.normalize();if(_uy.y<0.6){_uy.y=0.6;_uy.normalize();}/* (never tipped further than ~50°) */
      _ux.set(Math.cos(y),0,-Math.sin(y));_ux.addScaledVector(_uy,-_ux.dot(_uy)).normalize();_uz.crossVectors(_ux,_uy);
      PR.umb.addM(_um.makeBasis(_ux,_uy,_uz).scale(_us.set(hs,hs,hs)).setPosition(_a),UMB[(b.look.a[2]>>3)%UMB.length]);}
    else if(p==='bag'){b.hand(0,_a);PR.bag.add(_a.x,_a.y,_a.z,y,0,0,hs,BAG[(b.look.b[0]>>4)%BAG.length]);}
    if(p==='leash'&&b.leash&&b.leash.slot>=0){b.hand((b.leash.px-b.px)*Math.cos(y)-(b.leash.pz-b.pz)*Math.sin(y)>0.15?1:0,_a);/* (the lead in the hand on the dog's side: from the other it ran across the walker's front) */b.leash.hand(1,_b);_b.y+=0.04;for(let k=0;k<6;k++){const u0=k/6,u1=(k+1)/6;LEASH.seg(_a,_b,u0,u1);}}/* hand to collar, sagging */
    if(b.scarf){b.hand(5,_a);PR.scarf.add(_a.x,_a.y-0.03*hs,_a.z,y,0,0,hs,b.look.b[0]);}}
  for(const f of HOOK.ends)f();for(const k in PR)PR[k].end();for(const k in HAT)HAT[k].end();STROLLER.end();LEASH.end();flushHerds();flatFlush();}
/* instruments and the like: performers.js draws them from the bodies' hands (inst(b) per body shown); ends: once a frame, after them all */
export const HOOK={inst:null,ends:[]};
export const LEASH=(()=>{const N=40*6,P=new Float32Array(N*6),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3).setUsage(THREE.DynamicDrawUsage));g.setDrawRange(0,0);
  const l=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x2a1a14}));l.frustumCulled=false;PROPG.add(l);let n=0;
  const at=(a,b,u,o)=>{const sag=Math.sin(u*Math.PI)*0.18;P[o]=a.x+(b.x-a.x)*u;P[o+1]=a.y+(b.y-a.y)*u-sag;P[o+2]=a.z+(b.z-a.z)*u;};
  return {seg(a,b,u0,u1){if(n>=N)return;at(a,b,u0,n*6);at(a,b,u1,n*6+3);n++;},end(){g.setDrawRange(0,n*2);l.visible=n>0;g.attributes.position.needsUpdate=true;n=0;}};})();
export function propRoots(){return [PROPG];}

// ---------------------------------------------------------------- per frame
const HERDS=[];
export function addHerd(h){HERDS.push(h);return h;}
export function flushHerds(){for(const h of HERDS)h.flush();}
/* (to compare: every herd drawn the plain old way, flat and faceless; ?plainpeople at load, or plainPeople(true) from the console) */
export function plainPeople(on){for(const h of HERDS)h.mesh.material=vatMat(h.kit,false,on);}
export function herdRoots(){return HERDS.filter(h=>h.proxy).map(h=>h.proxy).concat([PROPG],flatRoots());}
