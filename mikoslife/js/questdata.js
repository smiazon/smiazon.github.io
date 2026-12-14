// ============================================================================
//  Quests (2026-12-13, the owner: ten animal friends, ten quests, ten gifts). Data only: the quest engine (quests.js) runs it, the
//  small activities are js/questplay.js. Story bible: data/quests/QUESTS.md.
//  Round 2 (2026-12-13, the owner: "the quest lines dont make any sense ... make the quest lines have activities ... not related to
//  the map, make it more personal to the animals ... a hook story and a mindblowing clever part ... make it obvious what to do"):
//  every story is a small want of the friend's own, two to four things to do with your paws, one turn at the end that changes it all.
//
//  How a quest is found (GTA style)
//   linear (auto: true): walk near the friend and it starts by itself.
//   pearls, branching: the friend calls, X to talk, it says its want (offer) and the start goes on the mini map and the map (goal).
//   Walk there and it begins.
//  Shapes the engine reads
//  NPC: { id, name, species, colour, size (m tall before GROW in questnpc.js), gait:{walk,run (m/s), style}, call:{kind, lines[], steps, from},
//         home:[x,z] where it wanders, bonds, personality, story (shown on the map's card once the quest is done) }
//  QUEST: { id, title, type:'linear'|'pearls'|'branching', npc, start:[x,z] (where it happens), auto?, goal (the start's label),
//           offer?: [[who,text,delay]] (said at the friend's home), hook, turn (the clever part, for the docs), reward, beats:[step] }
//  Steps (in order). Spots are p:[dx,dz] from q.start (moved onto open ground), or x,z in the world.
//   {t:'talk', lines:[[who, text, delayMs]], choices?:[{say, set}]}  who: npc id, 'miko', or 'p' (someone else)
//   {t:'goto', p, r, mode:'lead'|'follow'|'free', npc?, label, pace?}
//   {t:'sneak', p, r, watch:[{p, face(deg), fov(deg), range}], noRun, fail:'retry'|'end', failLine}
//   {t:'find', items:[{p, r, what, snd?}]}  a glint, walk to it
//   {t:'play', kind, ...}  an activity, see questplay.js
//   {t:'wait', s, line?}  {t:'cine', p?, from:[dx,h,dz], to:[dx,h,dz], dur, move?, lines?}  {t:'give', item}
//   {t:'if', flag, then, else}  {t:'ending', ending, card}  {t:'end', ending?, card?}
// ============================================================================

export const TYPE_COL = { linear: '#ffb547', pearls: '#7fd6c2', branching: '#c48cff' };/* warm amber: quick joy, sea glass: a string of pearls, lilac: the deep ones */

export const ITEMS = {
  synth: { name: 'Mini synth', slot: 'tool', solo: false, note: 'Two octaves, warm and a bit wobbly. Plays with the radio.' },
  laser: { name: 'Laser pointer', slot: 'tool', solo: true, note: 'A red dot. Cats lose their minds. So do you.' },
  ball: { name: 'Soccer ball', slot: 'tool', solo: false, note: 'Drop, kick, G to call it back. Never lost.' },
  skateboard: { name: 'Skateboard', slot: 'tool', solo: true, note: 'Low, slow and very proud of itself.' },
  camera: { name: 'Polaroid camera', slot: 'tool', solo: true, note: 'Ten shots a pack. Each one slides out and wakes up slowly.' },
  kite: { name: 'Kite', slot: 'tool', solo: true, note: 'Flies where the wind is. The piers are best.' },
  recorder: { name: 'Recorder flute', slot: 'tool', solo: true, note: 'Hold space to breathe, keys for the notes. C major.' },
  smiphone: { name: 'Smiphone', slot: 'tool', solo: false, note: 'Photos, music, games and the stage. Works anywhere.' },
  bubbles: { name: 'Bubble wand', slot: 'tool', solo: true, note: 'Soap, water, one slow breath.' },
  frisbee: { name: 'Frisbee', slot: 'tool', solo: true, note: 'Throw it, run, catch it. Again.' },/* (2026-12-14, the owner: in place of the laser and the bubbles, inventory.js) */
  lantern: { name: 'Lantern', slot: 'tool', solo: true, note: 'A warm little light for the dark bits.' },
  telescope: { name: 'Telescope', slot: 'tool', solo: true, note: 'Brass, folding, a little dented. Sees far.' },
};

// ---------------------------------------------------------------- the ten friends
/* (2026-12-14, the owner approved revised stories: each friend's want, its activities and its turn rewritten to tell exactly that story.
   And "make the dialogue slower ... simpler ... more human ... unique pauses, like ugh..": short everyday lines, each friend its own
   fillers, a | in a line is a held breath (quests.js say), and the things to do spread further apart) */
export const NPCS = [
  { id: 'bobo', name: 'Bobo', species: 'monkey', colour: 0x7a6650, size: 0.7,
    gait: { walk: 1.6, run: 5.2, style: 'bouncy knuckle-walk, never walks in a straight line' },
    call: { kind: 'chase', from: 'behind', steps: 'quick pads', lines: ['Psst. Over here.', 'Can you keep a secret?'] },
    home: [278, 112], bonds: [{ id: 'pistache', how: 'big brother by choice' }, { id: 'nonna', how: 'she taught him to sit still for one whole song' }],
    personality: 'Loud, generous, throws parties for everyone but himself.',
    story: 'Bobo threw a party for every new animal in town. Nobody ever threw one for him. So he threw Miko the one he always wanted.' },
  { id: 'pistache', name: 'Pistache', species: 'piglet', colour: 0xf2b8b0, size: 0.45,
    gait: { walk: 1.1, run: 3.0, style: 'trotting tip-toe, a little skip every fourth step' },
    call: { kind: 'sing', from: 'side', steps: 'tiny trotters', lines: ['La la la. Oh. Hello.', 'Do you know about cables?'] },
    home: [285.3, -310.4], bonds: [{ id: 'bobo', how: 'his big brother by choice' }, { id: 'remi', how: 'shares his crusts with him' }],
    personality: 'Shy, careful, hums when he is nervous. Dreams big in a small voice.',
    story: 'Pistache keeps the festival cables straight, so the show can happen. All his life he wanted to stand on that stage.' },
  { id: 'sol', name: 'Sol', species: 'iguana', colour: 0x6aa860, size: 0.4,
    gait: { walk: 0.6, run: 2.6, style: 'slow, freezes mid-step to think, then darts' },
    call: { kind: 'still', from: 'above', steps: 'a dry scratch', lines: ['Psst. Up here.', 'No, higher.'] },
    home: [-33.8, -25.4], bonds: [{ id: 'tico', how: 'cousins, not speaking since a silly fight' }],
    personality: 'Old, dry, very precise. Lonelier than he lets on.',
    story: 'Sol made up a monster so someone would come and sit with him at night. It was only ever a branch.' },
  { id: 'colette', name: 'Colette', species: 'pigeon', colour: 0x9aa0b0, size: 0.3,
    gait: { walk: 0.9, run: 2.0, style: 'head-bob strut, short hops ahead' },
    call: { kind: 'flyby', from: 'above', steps: 'wing claps', lines: ['Coo. You there. The dog.', 'Come here. Quick.'] },
    home: [475.2, 708.3], bonds: [{ id: 'augustin', how: 'he kept her own egg warm, long ago' }],
    personality: 'Bossy, theatrical, keeps lists. Thinks she is plain.',
    story: 'Colette was scared her chick would only ever see grey. The chick looked past every photo, right at her.' },
  { id: 'augustin', name: 'Augustin', species: 'turtle', colour: 0x5a7a4a, size: 0.35,
    gait: { walk: 0.25, run: 0.4, style: 'very slow, stops to look at things' },
    call: { kind: 'slow', from: 'ahead', steps: 'a soft shell tap, a long gap, another', lines: ['Hello. Take your time.', 'I have been walking to you since lunch.'] },
    home: [346.3, 625.6], bonds: [{ id: 'colette', how: 'kept her egg warm' }, { id: 'lin', how: 'Sunday cards for forty years' }],
    personality: 'Patient, funny in a slow way, forgets nothing.',
    story: 'Augustin wanted to be fast his whole life. Then he was, once. He gave away the kite so he could want something again.' },
  { id: 'tico', name: 'Tico', species: 'gecko', colour: 0xe8a040, size: 0.15,
    gait: { walk: 2.0, run: 6.0, style: 'zip, stop, look, zip' },
    call: { kind: 'whisper', from: 'wall', steps: 'tiny sticky taps', lines: ['Psst. Down here.', 'Do not look. Okay, look.'] },
    home: [9, 328.9], bonds: [{ id: 'sol', how: 'cousin, wants to make up' }],
    personality: 'Nervous, loves a plan, whispers even when no one is near.',
    story: 'Tico always dropped his tail and ran. It grows back. When a crow took it, he stayed and got it back. The first time ever.' },
  { id: 'lin', name: 'Lin', species: 'panda', colour: 0xf0f0ea, size: 0.9,
    gait: { walk: 0.8, run: 2.2, style: 'heavy rolling waddle, sits whenever possible' },
    call: { kind: 'sit', from: 'ahead', steps: 'a big soft thump', lines: ['Oh good. A dog.', 'Could you sit with me a minute.'] },
    home: [78.6, -402.3], bonds: [{ id: 'augustin', how: 'Sunday cards, forty years' }, { id: 'nonna', how: 'her neighbour' }],
    personality: 'Calm, wry, a little lonely, good at pretending she is not.',
    story: 'Lin loses count of the stars at the same number every night. It is how many years ago her mum taught her to count them.' },
  { id: 'pique', name: 'Pique', species: 'hedgehog', colour: 0x8a6a4a, size: 0.2,
    gait: { walk: 0.9, run: 2.4, style: 'shuffling scurry, rolls into a ball when surprised' },
    call: { kind: 'hum', from: 'ground', steps: 'a rustle and a little sneeze', lines: ['Hm hm hmm.', 'Oh. Do you hear that too.'] },
    home: [-36, 488], bonds: [{ id: 'nonna', how: 'she owes him a song' }],
    personality: 'Shy, dreamy, a collector of small sounds.',
    story: 'Pique\'s sleepy song had a hole at the end. The missing sound was a friend, far away, calling back.' },
  { id: 'remi', name: 'Rémi', species: 'raccoon kit', colour: 0x8a8a90, size: 0.35,
    gait: { walk: 1.4, run: 4.4, style: 'scampering, hands always busy' },
    call: { kind: 'tug', from: 'behind', steps: 'small claws on cardboard', lines: ['Excuse me. You dropped this.', 'Okay you did not drop it.'] },
    home: [-425.9, 321.4], bonds: [{ id: 'pistache', how: 'he shares his crusts' }],
    personality: 'Cheeky, quick, a little thief with a strict code.',
    story: 'Rémi followed a smell to his mum\'s old bakery. She is gone. The baker still makes her pie every night, so it smells like home.' },
  { id: 'nonna', name: 'Nonna', species: 'otter', colour: 0x6a4a30, size: 0.6,
    gait: { walk: 1.0, run: 3.2, style: 'slinky lope on land, floats in water' },
    call: { kind: 'splash', from: 'water', steps: 'wet pats and a splash', lines: ['Hoo. Hoo. Over here.', 'Can you kick?'] },
    home: [619.6, -430.8], bonds: [{ id: 'bobo', how: 'taught him to sit through one whole song' }, { id: 'lin', how: 'neighbours' }],
    personality: 'Bossy grandma energy, laughs at her own jokes. Used to.',
    story: 'Nonna was the best keeper on the river. Her grandkits moved away and stopped calling. Now Miko comes to shoot, same time every day.' },
];

// ---------------------------------------------------------------- the ten quests
export const QUESTS = [
  // ===== LINEAR (amber): quick, bright, starts by itself when you walk near
  { id: 'q_bobo', title: 'Welcome Party', type: 'linear', auto: true, npc: 'bobo', start: [290, 112], goal: 'The party pole', reward: 'synth',
    hook: 'You\'re new, right? I throw a party for everyone new.', turn: 'Bobo throws every new animal a party. Nobody ever threw him one, so he throws Miko the welcome he always wanted.',
    beats: [
      { t: 'cine', from: [-3, 0.7, -4], to: [0, 0.6, 0], dur: 2.4 },
      { t: 'talk', lines: [['bobo', 'Psst. Hey. Hey you.', 0], ['bobo', 'You\'re new, right? New in town?', 1200], ['miko', 'Um. Yes?', 1000], ['bobo', 'Ha. I knew it. Okay okay okay.', 1100], ['bobo', 'I throw a party for everyone new. Everyone.', 1300], ['bobo', 'Help me set up?', 1100]] },
      { t: 'goto', p: [0, 0], r: 4, mode: 'lead', label: 'The party pole' },
      { t: 'talk', lines: [['bobo', 'Balloons first. Three.', 600], ['bobo', 'They blew all over the place. Ugh..', 1300], ['bobo', 'Bring them back to the pole.', 1200]] },
      { t: 'play', kind: 'carry', items: [[-24, 15], [22, 19], [9, -26]], to: [0, 0], target: 'pole', look: 'balloon', colours: [0xe8423a, 0x3a9ae8, 0xffc23a], goal: 'Bring the balloons to the pole', itemLabel: 'A balloon', toLabel: 'The party pole' },
      { t: 'talk', lines: [['bobo', 'Good. Good good.', 600], ['bobo', 'Now the party song. I drum.', 1200], ['bobo', 'You tap when the ring closes.', 1200]] },
      { t: 'play', kind: 'beat', n: 6, tempo: 1.0, goal: 'Tap on the beat', word: 'Tap' },
      { t: 'talk', lines: [['bobo', 'Okay. Go stand by the pole.', 600], ['bobo', 'Close your eyes. No peeking.', 1300]] },
      { t: 'goto', p: [0, 1.5], r: 2.5, mode: 'free', label: 'Stand by the pole' },
      { t: 'wait', s: 3.5, line: 'Shuffling. Giggles. Shh.' },
      { t: 'cine', from: [3, 1.6, 4], to: [0, 0.6, 0], dur: 4, lines: [['bobo', 'Okay. Open them.', 300], ['bobo', 'Surprise.', 900]] },
      { t: 'talk', lines: [['pistache', 'Surprise.', 400], ['remi', 'Surprise. I brought a bottle cap.', 1100], ['miko', 'Wait. This is for me?', 1300], ['bobo', 'Of course it\'s for you.', 1200], ['bobo', 'Welcome home, Miko.', 1400], ['miko', 'Did anyone throw you one? When you came?', 1500], ['bobo', 'Me? Ha. Um.', 1300], ['bobo', '...', 1400], ['bobo', 'No. Nobody did.', 1400], ['bobo', 'So I throw the one I wanted. Every time.', 1500], ['bobo', 'Balloons. A song. Someone saying,| hey. We\'re glad you\'re here.', 1600], ['miko', 'Hey, Bobo. We\'re glad you\'re here.', 1600], ['bobo', '...Oh.', 1500], ['bobo', 'Ugh.. don\'t. I\'ll cry on the balloons.', 1400]] },
      { t: 'talk', lines: [['bobo', 'A party needs music. This is yours.', 900]] },
      { t: 'give', item: 'synth' },
      { t: 'end', ending: 'one', card: 'Glad you\'re here' }] },

  { id: 'q_tico', title: 'Tail Tale', type: 'linear', auto: true, npc: 'tico', start: [-20.5, 323.7], goal: 'The crow\'s nest', reward: 'frisbee',
    hook: 'A crow took my tail. I want it back.', turn: 'Tico has dropped his tail to run from every scary thing in his life. This time he stays and fights for it.',
    beats: [
      { t: 'cine', from: [1.2, 1.0, 1.6], to: [0, 0.3, 0], dur: 2.4 },
      { t: 'talk', lines: [['tico', 'Psst. Down here.', 0], ['tico', 'Um. A crow took my tail.', 1300], ['miko', 'Your tail came off?', 1100], ['tico', 'I drop it. When I\'m scared. It grows back.', 1400], ['tico', 'I\'ve dropped it my whole life. Dogs. Cats. Loud cars.', 1600], ['tico', 'Drop it and run. That\'s my plan.', 1400], ['tico', 'But this time| a crow took it. And I...', 1600], ['tico', 'I want it back.', 1500], ['tico', 'Will you come with me? Quietly?', 1300]] },
      { t: 'goto', p: [-16, -12], r: 4, mode: 'lead', label: 'Near the nest' },
      { t: 'talk', lines: [['tico', 'Shh. A man sleeps by the nest.', 600], ['tico', 'He has a torch. Uh. Walk slow.', 1400], ['tico', 'Stay out of the light.', 1200]] },
      { t: 'sneak', p: [0, 10], r: 3, watch: [{ p: [7, 1], face: -100, fov: 70, range: 10 }], noRun: true, fail: 'retry', failLine: 'He stirs. Back a bit. Slower.' },
      { t: 'talk', lines: [['tico', 'The nest is up high. Too high.', 600], ['tico', 'Stack the crates. When the arrow is in the light.', 1400]] },
      { t: 'play', kind: 'swing', look: 'stack', at: [0, 10], n: 3, keep: true, goal: 'Stack the crates', word: 'Stack' },
      { t: 'find', items: [{ p: [0, 10], r: 2.5, what: 'Up the crates' }] },
      { t: 'talk', lines: [['p', 'Caw.', 400], ['tico', 'Oh no. Oh no no. She\'s big.', 1300], ['tico', 'I could just run. I could grow a new one.', 1500], ['tico', '...', 1400], ['tico', 'No. That one\'s mine.', 1400], ['tico', 'Stay with me? Don\'t move when she flaps.', 1400]] },
      { t: 'play', kind: 'beat', n: 5, tempo: 1.1, goal: 'Stand your ground', word: 'Stay' },
      { t: 'talk', lines: [['p', 'Caw. Caw.', 400], ['tico', 'She dropped it. She dropped it.', 1300], ['tico', 'I didn\'t run.', 1500], ['tico', 'I always run. Not today.', 1500], ['miko', 'You were brave.', 1200], ['tico', 'Ugh.. my legs are still shaking. But yes.', 1500]] },
      { t: 'talk', lines: [['tico', 'This was in her nest too. A frisbee. It\'s yours.', 900]] },
      { t: 'give', item: 'frisbee' },
      { t: 'end', ending: 'one', card: 'He stayed' }] },

  { id: 'q_nonna', title: 'Too Small to Play', type: 'linear', auto: true, npc: 'nonna', start: [631.6, -430.8], goal: 'Nonna\'s goal', reward: 'ball',
    hook: 'Bet you can\'t score on me.', turn: 'The best keeper on the river lost her grandkits to far away. She challenges everyone just to have someone to play with.',
    beats: [
      { t: 'cine', from: [-6, 0.5, 0], to: [0, 0.4, 0], dur: 2.4 },
      { t: 'talk', lines: [['nonna', 'Hoo. Hoo. You there.', 0], ['nonna', 'Bet you can\'t score on me.', 1300], ['miko', 'Bet I can.', 1000], ['nonna', 'Ha. They all say that.', 1300], ['nonna', 'Best keeper on the river. Forty years.', 1400], ['nonna', 'Set up the goal first. Two posts.', 1300]] },
      { t: 'goto', p: [0, 0], r: 6, mode: 'lead', label: 'Nonna\'s goal' },
      { t: 'play', kind: 'carry', items: [[-18, -13], [19, -15]], to: [0, 7], place: [[-1.8, 7], [1.8, 7]], look: 'post', goal: 'Bring the posts to the goal', itemLabel: 'A post', toLabel: 'The goal' },
      { t: 'talk', lines: [['nonna', 'Good. I stand here. You shoot.', 600], ['nonna', 'Kick when the arrow is in the light.', 1300], ['nonna', 'Nobody\'s scored on me in years. Hmph.', 1400]] },
      { t: 'play', kind: 'swing', look: 'goal', goalAt: [0, 7], npcAt: [0, 7.6], n: 3, width: 0.22, goal: 'Score three goals', word: 'Kick', hitWords: ['Goal', 'Goal again', 'Three'], missWord: 'Saved' },
      { t: 'talk', lines: [['nonna', 'Three.', 600], ['nonna', 'Three. On me.', 1400], ['nonna', 'Ha.', 1300], ['nonna', 'Ha ha. Hoo hoo hoo.', 1100], ['nonna', 'Oh. Oh my.| I haven\'t laughed like that in years.', 1600], ['miko', 'Years?', 1100], ['nonna', 'My grandkits played here. Every day.', 1400], ['nonna', 'They moved away. Ahh.. they don\'t call much now.', 1600], ['nonna', 'So I ask everyone. Bet you can\'t score on me.', 1500], ['nonna', 'Really I just want someone to kick a ball at me.', 1500], ['nonna', 'Come back tomorrow? Same time?', 1400], ['miko', 'Same time.', 1100]] },
      { t: 'talk', lines: [['nonna', 'Take the ball. Now you have to come back.', 900]] },
      { t: 'give', item: 'ball' },
      { t: 'end', ending: 'one', card: 'Same time tomorrow' }] },

  { id: 'q_remi', title: 'Pie Night', type: 'linear', auto: true, npc: 'remi', start: [-394.7, 339.4], goal: 'Rémi\'s corner', reward: 'skateboard',
    hook: 'Do you smell that? That\'s my mum\'s pie.', turn: 'The smell leads to the bakery where Rémi\'s mum used to work. She is gone. The baker makes her pie every night so it still smells like home.',
    beats: [
      { t: 'cine', from: [0, 1.2, 4], to: [0, 0.4, 0], dur: 2.4 },
      { t: 'talk', lines: [['remi', 'Excuse me. You dropped this.', 0], ['miko', 'That\'s a bottle cap.', 1100], ['remi', 'Okay. Fine. I just wanted to talk.', 1200], ['remi', 'Wait. Wait wait. Sniff.', 1300], ['remi', 'Do you smell that? That\'s my mum\'s pie.', 1400], ['remi', 'I swear. Apples and that burnt sugar bit.', 1400], ['remi', 'Your nose is better than mine. Help me find her?', 1400]] },
      { t: 'play', kind: 'scent', to: [424.2, 106.4], goal: 'Follow the smell' },
      { t: 'talk', lines: [['remi', 'Here. It\'s coming from here.', 600], ['remi', 'L\'Amour du Pain. Huh.', 1300], ['p', 'Back door\'s open, little ones.', 1400], ['p', 'Help me with the pies? They\'re hot.', 1400]] },
      { t: 'play', kind: 'carry', items: [[412, 98], [436, 96], [426, 120]], to: [424.2, 106.4], target: 'pie', look: 'slice', goal: 'Bring the pies to the window', itemLabel: 'A pie', toLabel: 'The window' },
      { t: 'talk', lines: [['p', 'Thank you. Hm.', 600], ['p', 'Wait. I know that face.', 1400], ['p', 'You\'re Mireille\'s boy.', 1500], ['remi', 'You know my mum? Where is she?', 1300], ['p', 'She worked here. Nights. This was her pie.', 1600], ['p', 'Oh, little one.| She\'s gone. Last winter.', 1800], ['remi', '...', 1600], ['remi', 'Oh.', 1500], ['remi', 'I knew. Um. I think I knew.', 1600], ['p', 'I make her pie every night. Her way.', 1600], ['p', 'So the street still smells like her.', 1500], ['p', 'So you can always find home.', 1500], ['remi', 'It does.| It smells like home.', 1700]] },
      { t: 'talk', lines: [['remi', 'The baker says this was by the bins. Too big for me. You take it.', 900]] },
      { t: 'give', item: 'skateboard' },
      { t: 'end', ending: 'one', card: 'Smells like home' }] },

  // ===== STRING OF PEARLS (sea glass): talk to start, one thread with beads along it
  { id: 'q_colette', title: 'First Morning', type: 'pearls', npc: 'colette', start: [475.2, 598.3], goal: 'Colette\'s nest', reward: 'camera',
    hook: 'My egg hatches soon. I want her first look to be pretty.', turn: 'Colette fears her chick will only know a grey pigeon life. The chick ignores the photos and stares at her. She was the pretty thing.',
    offer: [['colette', 'Coo. You there. The dog.', 0], ['colette', 'My egg hatches soon. Very soon.', 1300], ['colette', 'And I\'m worried. Hm.', 1300], ['colette', 'Pigeon life is so grey. Grey stones. Grey sky. Grey me.', 1600], ['colette', 'Meet me at my nest. I have a plan.', 1300]],
    beats: [
      { t: 'cine', from: [2.5, 1.4, 2.5], to: [0, 0.3, 0], dur: 2.6 },
      { t: 'talk', lines: [['colette', 'You came. Good. Here is the plan.', 400], ['colette', 'Pretty things. Photos of them. For her.', 1400], ['colette', 'So the first thing she sees isn\'t grey.', 1400], ['colette', 'Here. Borrow my camera. Careful with it.', 1400], ['colette', 'Three pretty things. Go. Coo. Go.', 1300]] },
      { t: 'play', kind: 'photo', things: [{ look: 'flower', p: [20, 11], name: 'a flower', after: 'Pink. Good. Pink is not grey.' }, { look: 'balloon', p: [-22, 15], name: 'a red balloon', after: 'Red. Like a little sun.' }, { look: 'cat', p: [11, -24], name: 'a sleepy cat', after: 'Soft. Shh. Don\'t wake it.' }], goal: 'Take a photo of' },
      { t: 'goto', p: [0, 0], r: 3, mode: 'free', label: 'Back to the nest' },
      { t: 'talk', lines: [['colette', 'Good. Put them round the nest. There. And there.', 500], ['colette', 'Pink. Red. Soft. All the pretty things.', 1400]] },
      { t: 'cine', from: [1.6, 0.8, 1.6], to: [0, 0.2, 0], dur: 3.4, lines: [['colette', 'Oh. Oh. She\'s coming out.', 300]] },
      { t: 'talk', lines: [['p', 'Peep.', 400], ['colette', 'Look, little one. A flower. See?', 1300], ['p', 'Peep.', 1300], ['colette', 'No. Over here. The balloon.', 1300], ['colette', 'Why is she...| hm.', 1500], ['colette', 'She\'s looking at me.', 1500], ['colette', 'Just me. Plain grey me.', 1500], ['miko', 'I think she likes what she sees.', 1400], ['colette', '...', 1600], ['colette', 'Coo. Oh. Oh, stop it. Both of you.', 1500], ['p', 'Peep.', 1200]] },
      { t: 'talk', lines: [['colette', 'Keep the camera. I don\'t need it now.', 900]] },
      { t: 'give', item: 'camera' },
      { t: 'end', ending: 'one', card: 'The pretty thing' }] },

  { id: 'q_augustin', title: 'The Fast Day', type: 'pearls', npc: 'augustin', start: [391.3, 703.5], goal: 'Augustin\'s grass', reward: 'kite',
    hook: 'All my life I wanted to be fast. Just once.', turn: 'Augustin is finally fast and misses the years of wanting it. He gives away the kite to go back to slow, and hungry for something.',
    offer: [['augustin', 'Hello. Take your time.', 0], ['augustin', 'I have been walking to you| since lunch.', 1800], ['augustin', 'All my life I wanted to be fast.', 1600], ['augustin', 'Just once. Today maybe.', 1600], ['augustin', 'Meet me on the grass. I left early.| Yesterday.', 1800]],
    beats: [
      { t: 'cine', from: [3, 1.4, -3], to: [0, 0.3, 0], dur: 2.8 },
      { t: 'talk', lines: [['augustin', 'Ah. You\'re here.', 500], ['augustin', 'I made a kite. For going fast.', 1600], ['augustin', 'It\'s in bits. All over.| Hmm.', 1700], ['augustin', 'Bring me the bits. No rush.| Well. A little rush.', 1700]] },
      { t: 'play', kind: 'carry', items: [[-20, 11], [18, 17], [7, -22]], to: [0, 0], npcAt: [0, 0.8], look: ['stick', 'paper', 'string'], goal: 'Bring the kite bits', itemLabel: 'A kite bit', toLabel: 'Augustin' },
      { t: 'talk', lines: [['augustin', 'Now run with it. Catch the wind.', 500], ['augustin', 'When the arrow is in the light.', 1500]] },
      { t: 'play', kind: 'swing', look: 'gust', n: 4, goal: 'Lift the kite', word: 'Lift', missWord: 'No wind' },
      { t: 'talk', lines: [['augustin', 'Tie the string to my shell.', 500], ['augustin', 'Run beside me. Here we...| go.', 1600]] },
      { t: 'play', kind: 'tow', to: [32, 24], speed: 2.6, goal: 'Run with him', toLabel: 'Keep up' },
      { t: 'talk', lines: [['augustin', 'I\'m fast. Look at me. I\'m fast.', 400], ['augustin', 'Huh.', 1600], ['augustin', 'It\'s over already.', 1600], ['augustin', 'Ninety years I wanted that.', 1700], ['augustin', 'Every slow morning. Wanting it.', 1700], ['augustin', '...', 1700], ['augustin', 'The wanting was the good part.| Wasn\'t it.', 1800], ['augustin', 'Ugh.. I miss it already.', 1600]] },
      { t: 'talk', lines: [['augustin', 'Here. You take the kite.', 800], ['augustin', 'I want to be slow again. And want something.', 1600]] },
      { t: 'give', item: 'kite' },
      { t: 'end', ending: 'one', card: 'Slow again' }] },

  { id: 'q_pique', title: 'The Last Note', type: 'pearls', npc: 'pique', start: [-37, 489], goal: 'Pique\'s bush', reward: 'recorder',
    hook: 'My sleepy song has a hole in it.', turn: 'The missing note of Pique\'s lullaby was the sound of a friend calling back.',
    offer: [['pique', 'Hm hm hmm.', 0], ['pique', 'Oh. Hi.', 1300], ['pique', 'My sleepy song. It has a hole in it.', 1500], ['pique', 'One sound is missing. At the very end.', 1500], ['pique', 'Meet me at my bush?', 1300]],
    beats: [
      { t: 'cine', from: [2, 1, 2], to: [0, 0.2, 0], dur: 2.6 },
      { t: 'talk', lines: [['pique', 'Hm. You came.', 400], ['pique', 'My song is three sounds. And then one more.', 1500], ['pique', 'Find the three first? Look for the sparkles.', 1500]] },
      { t: 'find', items: [{ p: [22, 13], r: 2.4, what: 'Drip, drop', snd: 'drip' }, { p: [-21, 9], r: 2.4, what: 'Creak', snd: 'rustle' }, { p: [6, -24], r: 2.4, what: 'Ting', snd: 'chimes' }] },
      { t: 'talk', lines: [['pique', 'Drip, creak, ting. Yes.', 400], ['pique', 'Play them with me. On the beat.', 1400]] },
      { t: 'play', kind: 'beat', n: 4, tempo: 1.2, look: 'note', goal: 'Play the song', word: 'Play' },
      { t: 'talk', lines: [['pique', 'And then...| hm.', 500], ['pique', 'There was a sound after. From far away.', 1600], ['pique', 'Every night. A dog, I think. Over there.', 1600], ['pique', 'Could you go and ask it? I\'m too slow.', 1600], ['pique', 'I\'ll wait here. I\'m good at waiting.', 1400]] },
      { t: 'play', kind: 'callback', at: [255, 305], npcAt: [0, 0], r: 14, goal: 'Bark at the dog', label: 'The dog', word: 'Bark', after: 'It barked back' },
      { t: 'goto', p: [0, 0], r: 3, mode: 'free', label: 'Back to Pique' },
      { t: 'talk', lines: [['pique', 'You\'re back. Did you find it?', 400], ['miko', 'I barked. It barked back. Then it left.', 1500], ['pique', 'Hm. Show me? How did it go?', 1500]] },
      { t: 'play', kind: 'bark', npcAt: [0, 0], goal: 'Bark', word: 'Bark' },
      { t: 'talk', lines: [['pique', 'Hey! Do that sound again!', 300]] },
      { t: 'play', kind: 'bark', npcAt: [0, 0], goal: 'Bark again', word: 'Bark' },
      { t: 'talk', lines: [['pique', 'Yes, yes! That\'s it! That\'s the missing sound!', 300], ['pique', 'Not the dog.| The answer.', 1700], ['pique', 'Someone far away, calling back.', 1600], ['pique', 'Every night it said, I\'m here too.', 1600], ['pique', '...', 1500], ['pique', 'Now it\'s you. Hm hm hmm.', 1500]] },
      { t: 'talk', lines: [['pique', 'Here. Now you can play it too.', 900]] },
      { t: 'give', item: 'recorder' },
      { t: 'end', ending: 'one', card: 'Someone calls back' }] },

  // ===== BRANCHING (lilac): talk to start, a choice picks the ending
  { id: 'q_pistache', title: 'The Mixed-Up Show', type: 'branching', npc: 'pistache', start: [-238.3, 693.6], goal: 'Backstage', reward: 'smiphone',
    hook: 'I keep the cables straight. The show starts soon and they\'re all tangled.', turn: 'The stage hand who keeps the show running has always dreamed of the stage. Tonight he gets to choose.',
    offer: [['pistache', 'La la la. Oh. Hello.', 0], ['pistache', 'I\'m the stage hand. Of the festival.', 1400], ['pistache', 'I keep the cables straight. That\'s my job.', 1500], ['pistache', 'And they\'re all tangled. Um. Oh no.', 1500], ['pistache', 'The show starts soon. Meet me backstage?', 1400]],
    beats: [
      { t: 'cine', from: [3, 1.4, 3], to: [0, 0.4, 0], dur: 2.6 },
      { t: 'talk', lines: [['pistache', 'You came. Look at this. Ugh..', 400], ['pistache', 'Each plug goes in its own colour. Blue to blue.', 1500], ['pistache', 'Pick one up. Carry it to its socket.', 1400]] },
      { t: 'play', kind: 'cables', n: 4, to: [-1.74, 2.44], ang: 2.52, plugs: [[15, 7], [-13, 13], [-15, -11], [11, -15]], goal: 'Plug each cable into its colour' },
      { t: 'talk', lines: [['pistache', 'Lights. Yes. Now the sound check.', 400], ['pistache', 'One, two. Tap with me.', 1300]] },
      { t: 'play', kind: 'beat', n: 4, tempo: 0.95, goal: 'Sound check', word: 'Tap' },
      { t: 'talk', lines: [['p', 'Five minutes, everyone.', 400], ['pistache', 'Phew. We did it.', 1300], ['pistache', 'You know what?| Um.', 1500], ['pistache', 'I always wanted to be up there. On the stage.', 1600], ['pistache', 'Since I was this small. Well. Smaller.', 1500], ['pistache', 'But I\'m the cable pig. The cables need me.', 1500], ['p', 'Hey. Cable guy. There\'s a spot open. Want it?', 1600], ['pistache', 'Me? Oh no. Oh no oh no.', 1400]],
        choices: [{ say: 'Go on. Step into the light.', set: 'stage' }, { say: 'Stay. Be proud of tonight.', set: 'back' }, { say: 'We\'ll go up together.', set: 'howl' }] },
      { t: 'if', flag: 'stage', then: [
        { t: 'cine', p: [13.3, -18.8], from: [7, 3, -9.8], to: [-1.7, 2.6, 2.4], dur: 6, lines: [['pistache', 'Um. Hi. Hello.', 600], ['pistache', 'La la la.', 1600], ['p', 'The crowd goes quiet. Then sings along.', 1600]] },
        { t: 'ending', ending: 'stage', card: 'In the light' }],
        else: [{ t: 'if', flag: 'howl', then: [
          { t: 'cine', p: [13.3, -18.8], from: [7, 3, -9.8], to: [-1.7, 2.6, 2.4], dur: 6, lines: [['pistache', 'You start. I\'m scared.', 600], ['miko', 'Awooo.', 1500], ['pistache', 'Oink. I mean.| Awooo.', 1500], ['p', 'The whole crowd howls.', 1500]] },
          { t: 'ending', ending: 'howl', card: 'Two voices' }],
          else: [
          { t: 'talk', lines: [['pistache', 'Yeah. Not today.', 600], ['pistache', 'Look. Every light is on. Every cable. Mine.', 1600], ['pistache', 'That show is happening because of me.', 1600]] },
          { t: 'wait', s: 6, line: 'The show starts. Every light works.' },
          { t: 'ending', ending: 'back', card: 'Backstage' }] }] },
      { t: 'talk', lines: [['pistache', 'Take this phone. Film the loud things for me.', 900]] },
      { t: 'give', item: 'smiphone' },
      { t: 'end' }] },

  { id: 'q_sol', title: 'The Night Monster', type: 'branching', npc: 'sol', start: [-82.1, -12.5], goal: 'Sol\'s wall', reward: 'lantern',
    hook: 'A monster scratches at my window every night.', turn: 'The monster is a branch in the wind. Sol knew. He made up the monster so someone would come and sit with him at night.',
    offer: [['sol', 'Psst. Up here.', 0], ['sol', 'No.| Higher.', 1400], ['sol', 'Something scratches at my window. Every night.', 1500], ['sol', 'A monster. Hm. Almost certainly.', 1500], ['sol', 'Come by my wall tonight? I need a witness.', 1500]],
    beats: [
      { t: 'cine', from: [0, 1.2, 4], to: [0, 0.6, 0], dur: 2.6 },
      { t: 'talk', lines: [['sol', 'Ah. You came. Good.', 400], ['sol', 'It left marks. Scratches. All around.', 1500], ['sol', 'Follow them. I\'ll stay here. I\'m old.', 1500]] },
      { t: 'find', items: [{ p: [16, 9], r: 2.4, what: 'Scratch marks', snd: 'rustle' }, { p: [26, -7], r: 2.4, what: 'More scratches', snd: 'rustle' }, { p: [11, -20], r: 2.4, what: 'A snapped twig', snd: 'crunch' }] },
      { t: 'talk', lines: [['sol', 'Hm. Now listen. By my window.', 400], ['sol', 'There. Hear it? Scritch. Scritch.', 1500]] },
      { t: 'play', kind: 'reveal', p: [-5, 4], look: 'branch', goal: 'Find the monster', label: 'The scratching', word: 'Look', after: 'Only a branch. In the wind.' },
      { t: 'talk', lines: [['miko', 'It\'s a branch. It scratches when the wind blows.', 400], ['sol', '...', 1500], ['sol', 'Yes.', 1500], ['sol', 'I know.', 1500], ['miko', 'You knew?', 1200], ['sol', 'Hhh. Of course I knew. I\'m old, not silly.', 1600], ['sol', 'If I said I was lonely, would you come?', 1700], ['sol', 'A monster gets a visitor.| An old lizard doesn\'t.', 1800], ['sol', 'Sorry. Ugh..', 1500]],
        choices: [{ say: 'I\'ll stay till you fall asleep.', set: 'stay' }, { say: 'Tell me your worst joke.', set: 'jokes' }] },
      { t: 'if', flag: 'stay', then: [
        { t: 'wait', s: 5, line: 'The branch taps. Sol\'s eyes close.' },
        { t: 'talk', lines: [['sol', 'Still here?', 500], ['miko', 'Still here.', 1500], ['sol', 'Hm. Good.', 1700]] },
        { t: 'ending', ending: 'stay', card: 'Till he sleeps' }],
        else: [
        { t: 'talk', lines: [['sol', 'Why did the iguana cross the road?', 500], ['miko', 'Why?', 1300], ['sol', 'Hm.| I forgot the end.', 1800], ['miko', 'What do you call a dog in the sun? A hot dog.', 1500], ['sol', '...', 1500], ['sol', 'That is terrible.', 1400], ['sol', 'Another one.', 1500]] },
        { t: 'wait', s: 5, line: 'Terrible jokes, until the sky goes pale.' },
        { t: 'ending', ending: 'jokes', card: 'Till morning' }] },
      { t: 'talk', lines: [['sol', 'Here. A lantern. For the slow bits of the night.', 900]] },
      { t: 'give', item: 'lantern' },
      { t: 'end' }] },

  { id: 'q_lin', title: 'Counting Stars', type: 'branching', npc: 'lin', start: [103.6, -445.6], goal: 'Lin\'s grass', reward: 'telescope',
    hook: 'I count the stars every night. I always lose count.', turn: 'Lin always loses count at twenty-three, the years since her mum taught her to count them. She loses count on purpose so the counting never ends.',
    offer: [['lin', 'Oh good. A dog.', 0], ['lin', 'Could you sit with me tonight?', 1500], ['lin', 'I count the stars. Every night.', 1400], ['lin', 'And I always lose count. Mm.', 1500], ['lin', 'Meet me on the grass.', 1300]],
    beats: [
      { t: 'cine', from: [4, 2, 4], to: [0, 0.8, 0], dur: 2.8 },
      { t: 'talk', lines: [['lin', 'Mm. Too bright here.', 400], ['lin', 'Blow out my lanterns first? I\'d get up, but.| Well.', 1700]] },
      { t: 'play', kind: 'visit', npcAt: [0, 0], look: 'lantern', spots: [[19, 11], [-19, 14], [15, -19], [-17, -17]], goal: 'Blow out the lanterns', word: 'Blow', spotLabel: 'A lantern' },
      { t: 'goto', p: [0, 0], r: 3, mode: 'free', label: 'Sit with Lin' },
      { t: 'talk', lines: [['lin', 'There. Now count with me.', 400], ['lin', 'Each time one twinkles.', 1400]] },
      { t: 'play', kind: 'beat', n: 5, tempo: 1.3, look: 'star', goal: 'Count the stars', word: 'Count' },
      { t: 'talk', lines: [['lin', '...twenty-one. Twenty-two.', 400], ['lin', 'Twenty-three.', 1600], ['lin', 'Ugh. Lost it.', 1700], ['miko', 'Twenty-three. Same as yesterday?', 1400], ['lin', 'Same as every night.', 1600], ['lin', '...', 1600], ['lin', 'My mum taught me to count them. Right here.', 1600], ['lin', 'Twenty-three years ago.', 1700], ['lin', 'If I finish, then| it\'s done. Counting with her.', 1900], ['lin', 'So I lose count. On purpose. Silly, hm?', 1700]],
        choices: [{ say: 'Let\'s finish it. Together.', set: 'finish' }, { say: 'Start again. From one.', set: 'again' }] },
      { t: 'if', flag: 'finish', then: [
        { t: 'cine', from: [-3, 1.2, -3], to: [6, 30, 10], dur: 7, lines: [['lin', 'Twenty-four.', 1200], ['lin', 'Twenty-five. Twenty-six...', 1500], ['lin', 'All of them.', 1700], ['lin', 'Hi, Mum.', 1700]] },
        { t: 'ending', ending: 'finish', card: 'All of them' }],
        else: [
        { t: 'talk', lines: [['lin', 'Mm. From one, then.', 500], ['lin', 'One.', 1600], ['lin', 'Two.', 1500], ['lin', 'Three.', 1500], ['lin', '...Thank you.', 1700]] },
        { t: 'ending', ending: 'again', card: 'From one' }] },
      { t: 'talk', lines: [['lin', 'For the real ones. Come back on clear nights.', 900]] },
      { t: 'give', item: 'telescope' },
      { t: 'end' }] },
];

export const questById = id => QUESTS.find(q => q.id === id);
export const npcById = id => NPCS.find(n => n.id === id);
