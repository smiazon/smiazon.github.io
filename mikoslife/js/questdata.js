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
  telescope: { name: 'Telescope', slot: 'tool', solo: true, note: 'Brass, folding, a little dented. Sees far.' },
};

// ---------------------------------------------------------------- the ten friends
export const NPCS = [
  { id: 'bobo', name: 'Bobo', species: 'monkey', colour: 0x7a6650, size: 0.7,
    gait: { walk: 1.6, run: 5.2, style: 'bouncy knuckle-walk, never walks in a straight line' },
    call: { kind: 'chase', from: 'behind', steps: 'quick pads', lines: ['Psst. Over here.', 'Can you keep a secret?'] },
    home: [278, 112], bonds: [{ id: 'pistache', how: 'big brother by choice' }, { id: 'nonna', how: 'she taught him to sit still for one whole song' }],
    personality: 'Loud, generous, says yes before he hears the question.',
    story: 'Bobo throws a party for everyone new in town. Nobody threw one for him, so he never misses one.' },
  { id: 'pistache', name: 'Pistache', species: 'piglet', colour: 0xf2b8b0, size: 0.45,
    gait: { walk: 1.1, run: 3.0, style: 'trotting tip-toe, a little skip every fourth step' },
    call: { kind: 'sing', from: 'side', steps: 'tiny trotters', lines: ['La la la. Oh. Hello.', 'Do you know about cables?'] },
    home: [285.3, -310.4], bonds: [{ id: 'bobo', how: 'her big brother by choice' }, { id: 'remi', how: 'shares her crusts with him' }],
    personality: 'Sunny, a little shy, hums when she is nervous.',
    story: 'Pistache helps backstage every night and hums while she works. The band heard. Now the whole crowd sings her song.' },
  { id: 'sol', name: 'Sol', species: 'iguana', colour: 0x6aa860, size: 0.4,
    gait: { walk: 0.6, run: 2.6, style: 'slow, freezes mid-step to think, then darts' },
    call: { kind: 'still', from: 'above', steps: 'a dry scratch', lines: ['Psst. Up here.', 'No, higher.'] },
    home: [-33.8, -25.4], bonds: [{ id: 'tico', how: 'cousins, not speaking since a silly fight' }],
    personality: 'Dry, very precise, secretly soft.',
    story: 'Sol told Tico his jokes were silly. Tico came every night to say sorry, and every night he got shy and only scratched.' },
  { id: 'colette', name: 'Colette', species: 'pigeon', colour: 0x9aa0b0, size: 0.3,
    gait: { walk: 0.9, run: 2.0, style: 'head-bob strut, short hops ahead' },
    call: { kind: 'flyby', from: 'above', steps: 'wing claps', lines: ['Coo. You there. The dog.', 'Come here. Quick.'] },
    home: [475.2, 708.3], bonds: [{ id: 'augustin', how: 'he kept her own egg warm, long ago' }],
    personality: 'Bossy, theatrical, keeps lists.',
    story: 'Colette wanted her chick to see the world first. The chick saw a small dog first. She is still deciding how she feels.' },
  { id: 'augustin', name: 'Augustin', species: 'turtle', colour: 0x5a7a4a, size: 0.35,
    gait: { walk: 0.25, run: 0.4, style: 'very slow, stops to look at things' },
    call: { kind: 'slow', from: 'ahead', steps: 'a soft shell tap, a long gap, another', lines: ['Hello. Take your time.', 'I have been walking to you since lunch.'] },
    home: [346.3, 625.6], bonds: [{ id: 'colette', how: 'kept her egg warm' }, { id: 'lin', how: 'Sunday cards for forty years' }],
    personality: 'Patient, funny in a slow way, forgets nothing.',
    story: 'Augustin is ninety. He went fast once, pulled by a kite. He did not like it. He saw nothing at all.' },
  { id: 'tico', name: 'Tico', species: 'gecko', colour: 0xe8a040, size: 0.15,
    gait: { walk: 2.0, run: 6.0, style: 'zip, stop, look, zip' },
    call: { kind: 'whisper', from: 'wall', steps: 'tiny sticky taps', lines: ['Psst. Down here.', 'Do not look. Okay, look.'] },
    home: [9, 328.9], bonds: [{ id: 'sol', how: 'cousin, wants to make up' }],
    personality: 'Nervous, loves a plan, whispers even when no one is near.',
    story: 'Tico dropped his tail when a crow scared him. It grew back. The crow chick still sleeps in the old one.' },
  { id: 'lin', name: 'Lin', species: 'panda', colour: 0xf0f0ea, size: 0.9,
    gait: { walk: 0.8, run: 2.2, style: 'heavy rolling waddle, sits whenever possible' },
    call: { kind: 'sit', from: 'ahead', steps: 'a big soft thump', lines: ['Oh good. A dog.', 'Could you sit with me a minute.'] },
    home: [78.6, -402.3], bonds: [{ id: 'augustin', how: 'Sunday cards, forty years' }, { id: 'nonna', how: 'her neighbour' }],
    personality: 'Calm, wry, a little lonely, good at pretending she is not.',
    story: 'Lin counted stars every night. They were the town\'s windows. She was counting who was home.' },
  { id: 'pique', name: 'Pique', species: 'hedgehog', colour: 0x8a6a4a, size: 0.2,
    gait: { walk: 0.9, run: 2.4, style: 'shuffling scurry, rolls into a ball when surprised' },
    call: { kind: 'hum', from: 'ground', steps: 'a rustle and a little sneeze', lines: ['Hm hm hmm.', 'Oh. Do you hear that too.'] },
    home: [2.6, 761.9], bonds: [{ id: 'nonna', how: 'she owes him a song' }],
    personality: 'Shy, dreamy, a collector of small sounds.',
    story: 'Pique falls asleep to a song of small sounds. The last one, far away, was always a dog barking on the way home.' },
  { id: 'remi', name: 'Rémi', species: 'raccoon kit', colour: 0x8a8a90, size: 0.35,
    gait: { walk: 1.4, run: 4.4, style: 'scampering, hands always busy' },
    call: { kind: 'tug', from: 'behind', steps: 'small claws on cardboard', lines: ['Excuse me. You dropped this.', 'Okay you did not drop it.'] },
    home: [-425.9, 321.4], bonds: [{ id: 'pistache', how: 'she shares her crusts' }],
    personality: 'Cheeky, quick, a little thief with a strict code.',
    story: 'Rémi thinks he steals a pie every night. The baker writes his name in the crust.' },
  { id: 'nonna', name: 'Nonna', species: 'otter', colour: 0x6a4a30, size: 0.6,
    gait: { walk: 1.0, run: 3.2, style: 'slinky lope on land, floats in water' },
    call: { kind: 'splash', from: 'water', steps: 'wet pats and a splash', lines: ['Hoo. Hoo. Over here.', 'Can you kick?'] },
    home: [619.6, -430.8], bonds: [{ id: 'bobo', how: 'taught him to sit through one whole song' }, { id: 'lin', how: 'neighbours' }],
    personality: 'Bossy grandma energy, laughs at her own jokes.',
    story: 'Nonna let every shot in. Her grandkits were watching from the water. Now they play every day.' },
];

// ---------------------------------------------------------------- the ten quests
export const QUESTS = [
  // ===== LINEAR (amber): quick, bright, starts by itself when you walk near
  { id: 'q_bobo', title: 'Welcome Party', type: 'linear', auto: true, npc: 'bobo', start: [290, 112], goal: 'The party pole', reward: 'synth',
    hook: 'Can you keep a secret? Big party. A surprise.', turn: 'The party is for Miko. She set up her own welcome party.',
    beats: [
      { t: 'cine', from: [-3, 0.7, -4], to: [0, 0.6, 0], dur: 2 },
      { t: 'talk', lines: [['bobo', 'Psst. Can you keep a secret?', 0], ['bobo', 'Big party. Today. A surprise.', 900], ['miko', 'For who?', 700], ['bobo', 'Shh. Secret. Help me set up.', 900]] },
      { t: 'goto', p: [0, 0], r: 4, mode: 'lead', label: 'The party pole' },
      { t: 'talk', lines: [['bobo', 'Balloons first. Three of them.', 400], ['bobo', 'Grab one. Bring it to the pole.', 900]] },
      { t: 'play', kind: 'carry', items: [[-8, 5], [7, 6], [3, -8]], to: [0, 0], target: 'pole', look: 'balloon', colours: [0xe8423a, 0x3a9ae8, 0xffc23a], goal: 'Bring the balloons to the pole', itemLabel: 'A balloon', toLabel: 'The party pole' },
      { t: 'talk', lines: [['bobo', 'Good. Now the party song.', 400], ['bobo', 'I drum. You tap when the ring closes.', 900]] },
      { t: 'play', kind: 'beat', n: 6, tempo: 0.9, goal: 'Tap on the beat', word: 'Tap' },
      { t: 'talk', lines: [['bobo', 'Perfect. Now go stand by the pole.', 400], ['bobo', 'Close your eyes. No peeking.', 900]] },
      { t: 'goto', p: [0, 1.5], r: 2.5, mode: 'free', label: 'Stand by the pole' },
      { t: 'wait', s: 2.5, line: 'Shuffling. Giggles. Shh.' },
      { t: 'cine', from: [3, 1.6, 4], to: [0, 0.6, 0], dur: 3.4, lines: [['bobo', 'Okay. Open them.', 300], ['bobo', 'Surprise.', 600]] },
      { t: 'talk', lines: [['pistache', 'Surprise.', 300], ['remi', 'Surprise. I brought a bottle cap.', 700], ['miko', 'For me?', 800], ['bobo', 'You are new here. Nobody threw you a welcome party.', 900], ['bobo', 'So we did. You even blew up your own balloons.', 1100], ['bobo', 'Welcome home, Miko.', 900]] },
      { t: 'talk', lines: [['bobo', 'A party needs music. This is yours.', 600]] },
      { t: 'give', item: 'synth' },
      { t: 'end', ending: 'one', card: 'Welcome party' }] },

  { id: 'q_tico', title: 'Tail Tale', type: 'linear', auto: true, npc: 'tico', start: [-20.5, 323.7], goal: 'The crow\'s nest', reward: 'laser',
    hook: 'A crow took my tail. My actual tail.', turn: 'The crow chick sleeps in the tail like a scarf, and Tico\'s tail has already grown back.',
    beats: [
      { t: 'cine', from: [1.2, 1.0, 1.6], to: [0, 0.3, 0], dur: 2 },
      { t: 'talk', lines: [['tico', 'Psst. Down here.', 0], ['tico', 'A crow took my tail. My actual tail.', 1000], ['miko', 'Your tail came off?', 800], ['tico', 'Geckos drop them when scared. I was very scared.', 1000], ['tico', 'She keeps it in her nest. Come. Quietly.', 1000]] },
      { t: 'goto', p: [-6, -4], r: 4, mode: 'lead', label: 'Near the nest' },
      { t: 'talk', lines: [['tico', 'A man sleeps by the nest. With a torch.', 400], ['tico', 'Walk slowly. Stay out of the light.', 900]] },
      { t: 'sneak', p: [0, 4], r: 3, watch: [{ p: [4.5, 1], face: -95, fov: 70, range: 8 }], noRun: true, fail: 'retry', failLine: 'He stirs. Back a bit. Slower.' },
      { t: 'talk', lines: [['tico', 'The nest is up high. Too high.', 400], ['tico', 'Stack the crates. When the arrow is in the light.', 900]] },
      { t: 'play', kind: 'swing', look: 'stack', at: [0, 4], n: 3, keep: true, goal: 'Stack the crates', word: 'Stack' },
      { t: 'find', items: [{ p: [0, 4], r: 2.5, what: 'Up the crates' }] },
      { t: 'talk', lines: [['tico', 'There it is. My tail. Oh.', 500], ['tico', 'A baby crow. Wrapped up in it like a scarf.', 1100], ['tico', 'She is cold.', 900], ['tico', 'Wait. Look at me.', 1000], ['tico', 'My tail grew back. It always grows back. I forgot.', 1100], ['tico', 'She can keep the old one.', 1000]] },
      { t: 'talk', lines: [['tico', 'The crow kept this too. A little red dot. Here.', 600]] },
      { t: 'give', item: 'laser' },
      { t: 'end', ending: 'one', card: 'It grows back' }] },

  { id: 'q_nonna', title: 'Too Small to Play', type: 'linear', auto: true, npc: 'nonna', start: [631.6, -430.8], goal: 'Nonna\'s goal', reward: 'ball',
    hook: 'Bet you can not score on me.', turn: 'She let every goal in, on purpose, so her shy grandkits in the water could see a small one win.',
    beats: [
      { t: 'cine', from: [-6, 0.5, 0], to: [0, 0.4, 0], dur: 2 },
      { t: 'talk', lines: [['nonna', 'Hoo. Hoo. You there.', 0], ['nonna', 'Bet you can not score on me.', 900], ['miko', 'Bet I can.', 700], ['nonna', 'Ha. Set up the goal first. Two posts.', 900]] },
      { t: 'goto', p: [0, 0], r: 6, mode: 'lead', label: 'Nonna\'s goal' },
      { t: 'play', kind: 'carry', items: [[-6, -4], [6, -5]], to: [0, 7], place: [[-1.8, 7], [1.8, 7]], look: 'post', goal: 'Bring the posts to the goal', itemLabel: 'A post', toLabel: 'The goal' },
      { t: 'talk', lines: [['nonna', 'Good. I stand here. You shoot.', 400], ['nonna', 'Kick when the arrow is in the light.', 900]] },
      { t: 'play', kind: 'swing', look: 'goal', goalAt: [0, 7], npcAt: [0, 7.6], n: 3, goal: 'Score three goals', word: 'Kick', hitWords: ['Goal', 'Goal again', 'Three'], missWord: 'Wide' },
      { t: 'talk', lines: [['nonna', 'Three. Hoo.', 400], ['p', 'Again. Again.', 1000], ['nonna', 'Hear that? Over in the water.', 900], ['nonna', 'My grandkits. They think they are too small to play.', 1100], ['nonna', 'So I let you score. Every one.', 1100], ['miko', 'You let me?', 800], ['nonna', 'Now they saw a small one win. Do not tell them.', 1000]] },
      { t: 'talk', lines: [['nonna', 'Take the ball. Come back and play with them.', 600]] },
      { t: 'give', item: 'ball' },
      { t: 'end', ending: 'one', card: 'Too small to play' }] },

  { id: 'q_remi', title: 'Pie Night', type: 'linear', auto: true, npc: 'remi', start: [-394.7, 339.4], goal: 'The pie', reward: 'skateboard',
    hook: 'You dropped this. Okay, you did not. Do you smell pie?', turn: 'The pie has Rémi written in the crust. The baker leaves it out for him every night.',
    beats: [
      { t: 'cine', from: [0, 1.2, 4], to: [0, 0.4, 0], dur: 2 },
      { t: 'talk', lines: [['remi', 'Excuse me. You dropped this.', 0], ['miko', 'That is a bottle cap.', 800], ['remi', 'Okay. I just wanted to talk.', 800], ['remi', 'Do you smell that? Pie. Somewhere close.', 900], ['remi', 'My little sisters are so hungry. Your nose is better.', 1000]] },
      { t: 'play', kind: 'scent', to: [0, 0], goal: 'Follow the smell' },
      { t: 'talk', lines: [['remi', 'A pie. Cooling. All alone.', 400], ['remi', 'Three slices to the box. Only three. That is the code.', 900]] },
      { t: 'play', kind: 'carry', items: [[1.1, 0], [1.1, 0.45], [1.1, -0.45]], to: [7, -5], target: 'box', look: 'slice', goal: 'Bring three slices to the box', itemLabel: 'A slice', toLabel: 'The box', pie: [0, 0] },
      { t: 'talk', lines: [['remi', 'Wait. Look at the crust.', 500], ['remi', 'It says Rémi. My name. In the crust.', 1100], ['remi', 'She leaves it out every night. For me.', 1100], ['remi', 'I thought I was so sneaky.', 1000], ['miko', 'You are a little bit sneaky.', 900]] },
      { t: 'talk', lines: [['remi', 'This was by the pie. Too big for me. Just right for you.', 600]] },
      { t: 'give', item: 'skateboard' },
      { t: 'end', ending: 'one', card: 'His name in the crust' }] },

  // ===== STRING OF PEARLS (sea glass): talk to start, one thread with beads along it
  { id: 'q_colette', title: 'First Morning', type: 'pearls', npc: 'colette', start: [475.2, 598.3], goal: 'Colette\'s nest', reward: 'camera',
    hook: 'My egg hatches soon. She has never seen anything.', turn: 'The chick hatches early and sees Miko first. Now it thinks Miko is its mum.',
    offer: [['colette', 'Coo. You there. The dog.', 0], ['colette', 'My egg hatches soon. She has never seen anything.', 1000], ['colette', 'I want pictures of the world for her.', 1000], ['colette', 'Meet me at my nest.', 900]],
    beats: [
      { t: 'cine', from: [2.5, 1.4, 2.5], to: [0, 0.3, 0], dur: 2.4 },
      { t: 'talk', lines: [['colette', 'You came. Good. Here, a camera.', 300], ['colette', 'Three pretty things. Frame them. Snap.', 900]] },
      { t: 'play', kind: 'photo', things: [{ look: 'flower', p: [7, 4], name: 'a flower', after: 'Pink. She will like pink.' }, { look: 'balloon', p: [-8, 6], name: 'a red balloon', after: 'Red. Like a little sun.' }, { look: 'cat', p: [4, -9], name: 'a sleepy cat', after: 'Shh. Do not wake it.' }], goal: 'Take a photo of' },
      { t: 'goto', p: [0, 0], r: 3, mode: 'free', label: 'Back to the nest' },
      { t: 'cine', from: [1.6, 0.8, 1.6], to: [0, 0.2, 0], dur: 3, lines: [['colette', 'Oh. Oh. She is coming out.', 300]] },
      { t: 'talk', lines: [['p', 'Peep.', 300], ['colette', 'She opened her eyes.', 900], ['colette', 'Oh no. She looked at you first.', 1000], ['miko', 'Is that bad?', 800], ['colette', 'Baby birds love the first face they see. Forever.', 1000], ['colette', 'She thinks you are her mum.', 1000], ['p', 'Peep.', 900]] },
      { t: 'talk', lines: [['colette', 'Fine. You visit. Keep the camera. Bring pictures.', 600]] },
      { t: 'give', item: 'camera' },
      { t: 'end', ending: 'one', card: 'Peep' }] },

  { id: 'q_augustin', title: 'The Fast Day', type: 'pearls', npc: 'augustin', start: [391.3, 703.5], goal: 'Augustin\'s grass', reward: 'kite',
    hook: 'Today I want to go fast. Just once.', turn: 'The kite pulls him faster than he ever went. Everything is a blur. He asks to stop: slow was the good part.',
    offer: [['augustin', 'Hello. Take your time.', 0], ['augustin', 'I have been walking to you since lunch.', 1400], ['augustin', 'Today I want to go fast. Just once.', 1200], ['augustin', 'Meet me on the grass. I left early. Yesterday.', 1200]],
    beats: [
      { t: 'cine', from: [3, 1.4, -3], to: [0, 0.3, 0], dur: 2.6 },
      { t: 'talk', lines: [['augustin', 'I made a kite. It is in bits.', 300], ['augustin', 'Bring me the bits. One at a time.', 1000]] },
      { t: 'play', kind: 'carry', items: [[-7, 4], [6, 6], [2, -8]], to: [0, 0], npcAt: [0, 0.8], look: ['stick', 'paper', 'string'], goal: 'Bring the kite bits', itemLabel: 'A kite bit', toLabel: 'Augustin' },
      { t: 'talk', lines: [['augustin', 'Now run with it. Catch the wind.', 400], ['augustin', 'When the arrow is in the light.', 900]] },
      { t: 'play', kind: 'swing', look: 'gust', n: 4, goal: 'Lift the kite', word: 'Lift', missWord: 'No wind' },
      { t: 'talk', lines: [['augustin', 'Now tie the string to my shell.', 400], ['augustin', 'Run beside me.', 900]] },
      { t: 'play', kind: 'tow', to: [14, 10], speed: 2.6, goal: 'Run with him', toLabel: 'Keep up' },
      { t: 'talk', lines: [['augustin', 'I am fast. Look at me.', 300], ['augustin', 'Everything is a blur.', 900], ['augustin', 'I can not see the grass. Or you.', 1000], ['augustin', 'Stop. Please.', 900], ['augustin', 'Fast is nice. Slow is better. I see things.', 1200], ['augustin', 'I saw you smile just now.', 1000]] },
      { t: 'talk', lines: [['augustin', 'You keep the kite. You are the fast one.', 600]] },
      { t: 'give', item: 'kite' },
      { t: 'end', ending: 'one', card: 'Slow is better' }] },

  { id: 'q_pique', title: 'The Last Note', type: 'pearls', npc: 'pique', start: [89.5, 738.6], goal: 'Pique\'s bush', reward: 'recorder',
    hook: 'I lost my sleepy song.', turn: 'The last sound of his lullaby, far away every night, was Miko barking on her way home.',
    offer: [['pique', 'Hm hm hmm.', 0], ['pique', 'Oh. Hello. I lost my sleepy song.', 1000], ['pique', 'It ends with a sound. I can not remember it.', 1100], ['pique', 'Meet me at my bush.', 900]],
    beats: [
      { t: 'cine', from: [2, 1, 2], to: [0, 0.2, 0], dur: 2.4 },
      { t: 'talk', lines: [['pique', 'My song is three sounds. And one more.', 300], ['pique', 'Find the three. Look for the sparkles.', 1000]] },
      { t: 'find', items: [{ p: [8, 5], r: 2.4, what: 'Drip, drop', snd: 'drip' }, { p: [-8, 3], r: 2.4, what: 'Creak', snd: 'rustle' }, { p: [2, -9], r: 2.4, what: 'Ting', snd: 'chimes' }] },
      { t: 'talk', lines: [['pique', 'Drip, creak, ting. Yes.', 300], ['pique', 'Now play them with me. On the beat.', 900]] },
      { t: 'play', kind: 'beat', n: 4, tempo: 1.1, look: 'note', goal: 'Play the song', word: 'Play' },
      { t: 'talk', lines: [['pique', 'And then the last sound. Far away. Every night.', 400], ['pique', 'It goes. Hmm.', 1100], ['pique', 'Can you make any sound at all?', 1000]] },
      { t: 'play', kind: 'bark', goal: 'Make a sound', word: 'Bark' },
      { t: 'talk', lines: [['pique', 'That is it. That is the sound.', 300], ['pique', 'A dog, far away, every night.', 1000], ['pique', 'It was you. Walking home.', 1000], ['pique', 'My song ends with you.', 1000]] },
      { t: 'talk', lines: [['pique', 'Here. Now you can play it too.', 600]] },
      { t: 'give', item: 'recorder' },
      { t: 'end', ending: 'one', card: 'The last note' }] },

  // ===== BRANCHING (lilac): talk to start, a choice picks the ending
  { id: 'q_pistache', title: 'The Mixed-Up Show', type: 'branching', npc: 'pistache', start: [-238.3, 693.6], goal: 'Backstage', reward: 'smiphone',
    hook: 'The big show starts soon. The cables are all mixed up.', turn: 'The band\'s best song is the tune Pistache hums backstage. They play her song every night.',
    offer: [['pistache', 'La la la. Oh. Hello.', 0], ['pistache', 'The big show starts soon. The cables are all mixed up.', 1000], ['pistache', 'The band can not play without them.', 1000], ['pistache', 'Meet me backstage. Behind the big stage.', 1000]],
    beats: [
      { t: 'cine', from: [3, 1.4, 3], to: [0, 0.4, 0], dur: 2.4 },
      { t: 'talk', lines: [['pistache', 'You came. Look at this mess.', 300], ['pistache', 'Each plug goes in its own colour. Blue to blue.', 1000], ['pistache', 'Pick one up. Carry it to its socket.', 1000]] },
      { t: 'play', kind: 'cables', n: 4, to: [-1.74, 2.44], ang: 2.52, goal: 'Plug each cable into its colour' },
      { t: 'talk', lines: [['pistache', 'Lights. Yes. Now the sound check.', 300], ['pistache', 'One, two. Tap with me.', 900]] },
      { t: 'play', kind: 'beat', n: 4, tempo: 0.85, goal: 'Sound check', word: 'Tap' },
      { t: 'talk', lines: [['p', 'Who was humming just now?', 300], ['pistache', 'Me. Sorry.', 900], ['p', 'Do not be sorry. That tune.', 900], ['p', 'We hear it backstage every night. We made a song of it.', 1100], ['pistache', 'That is my humming.', 1000], ['pistache', 'They play my song. Every night. I never knew.', 1100], ['p', 'Want to sing it tonight? It is yours.', 1000]],
        choices: [{ say: 'Sing it. You can.', set: 'sing' }, { say: 'Sing it together.', set: 'duet' }, { say: 'Listen from the side.', set: 'wings' }] },
      { t: 'if', flag: 'sing', then: [
        { t: 'cine', p: [13.3, -18.8], from: [7, 3, -9.8], to: [-1.7, 2.6, 2.4], dur: 5, lines: [['pistache', 'Hello. This is my song.', 600], ['p', 'The crowd hums along.', 1400]] },
        { t: 'ending', ending: 'sing', card: 'Her song' }],
        else: [{ t: 'if', flag: 'duet', then: [
          { t: 'cine', p: [13.3, -18.8], from: [7, 3, -9.8], to: [-1.7, 2.6, 2.4], dur: 5, lines: [['pistache', 'You do the high bit.', 600], ['miko', 'Awoo.', 1300], ['pistache', 'Perfect.', 1000]] },
          { t: 'ending', ending: 'duet', card: 'Two voices' }],
          else: [
          { t: 'talk', lines: [['pistache', 'Not today. Today I just listen.', 600]] },
          { t: 'wait', s: 6, line: 'Her song fills the night.' },
          { t: 'ending', ending: 'wings', card: 'From the side' }] }] },
      { t: 'talk', lines: [['pistache', 'Take this phone. Film the loud things for me.', 600]] },
      { t: 'give', item: 'smiphone' },
      { t: 'end' }] },

  { id: 'q_sol', title: 'The Night Monster', type: 'branching', npc: 'sol', start: [-82.1, -12.5], goal: 'Sol\'s wall', reward: 'bubbles',
    hook: 'A monster scratches at my window every night.', turn: 'The monster is Tico, his little cousin, too shy to say sorry, so he only scratched.',
    offer: [['sol', 'Psst. Up here.', 0], ['sol', 'No, higher.', 1100], ['sol', 'A monster scratches at my window. Every night.', 1100], ['sol', 'I need a brave witness. Meet me by the wall.', 1100]],
    beats: [
      { t: 'cine', from: [0, 1.2, 4], to: [0, 0.6, 0], dur: 2.4 },
      { t: 'talk', lines: [['sol', 'It left a smell. Sniff it out.', 300]] },
      { t: 'play', kind: 'scent', to: [14, 8], goal: 'Follow the smell' },
      { t: 'talk', lines: [['sol', 'It went in the bushes. Something is in there.', 300], ['sol', 'Watch for the one that shakes.', 900]] },
      { t: 'play', kind: 'seek', who: 'tico', spots: [[11, 4], [18, 12], [9, 13], [16, 3]], n: 3, goal: 'Find the monster', runWords: ['It ran', 'So fast'] },
      { t: 'talk', lines: [['tico', 'Okay. Okay. It is me.', 300], ['sol', 'Tico?', 900], ['tico', 'I came every night. To say sorry.', 1000], ['tico', 'But I got shy. So I just scratched.', 1000], ['sol', 'You are the monster?', 900], ['tico', 'A very small one.', 900], ['sol', 'I said your jokes were silly. They were.', 1000], ['sol', 'I missed them.', 1100]],
        choices: [{ say: 'Tell him a joke, Tico.', set: 'joke' }, { say: 'Just sit together.', set: 'sit' }] },
      { t: 'if', flag: 'joke', then: [
        { t: 'talk', lines: [['tico', 'Why did the lizard sit on the wall?', 400], ['tico', 'Because the wall was warm.', 1500], ['sol', 'That is not a joke.', 1100], ['sol', 'Ha.', 1300]] },
        { t: 'ending', ending: 'joke', card: 'The worst joke' }],
        else: [
        { t: 'wait', s: 4, line: 'Two lizards on a warm wall.' },
        { t: 'talk', lines: [['sol', 'This is nice.', 400], ['tico', 'Same time tomorrow?', 1100]] },
        { t: 'ending', ending: 'sit', card: 'Warm wall' }] },
      { t: 'talk', lines: [['sol', 'Here. Bubbles. Tico likes to pop them.', 600]] },
      { t: 'give', item: 'bubbles' },
      { t: 'end' }] },

  { id: 'q_lin', title: 'Counting Stars', type: 'branching', npc: 'lin', start: [103.6, -445.6], goal: 'Lin\'s grass', reward: 'telescope',
    hook: 'I count the stars every night. I always lose count.', turn: 'Her stars are the town\'s windows. She was never counting stars. She was counting who was home.',
    offer: [['lin', 'Oh good. A dog.', 0], ['lin', 'Could you sit with me tonight?', 1200], ['lin', 'I count the stars. I always lose count.', 1100], ['lin', 'Meet me on the grass.', 1000]],
    beats: [
      { t: 'cine', from: [4, 2, 4], to: [0, 0.8, 0], dur: 2.6 },
      { t: 'talk', lines: [['lin', 'Too bright here. Blow out my lanterns first.', 300]] },
      { t: 'play', kind: 'visit', npcAt: [0, 0], look: 'lantern', spots: [[6, 4], [-6, 5], [5, -6], [-5, -5]], goal: 'Blow out the lanterns', word: 'Blow', spotLabel: 'A lantern' },
      { t: 'goto', p: [0, 0], r: 3, mode: 'free', label: 'Sit with Lin' },
      { t: 'talk', lines: [['lin', 'Now count with me. Each time one twinkles.', 300]] },
      { t: 'play', kind: 'beat', n: 5, tempo: 1.2, look: 'star', goal: 'Count the stars', word: 'Count' },
      { t: 'talk', lines: [['lin', 'Five. Six. Hmm.', 300], ['lin', 'That one just moved.', 1000], ['lin', 'That one has a curtain.', 1100], ['lin', 'Oh.', 1200], ['lin', 'Those are windows. They were always windows.', 1100], ['lin', 'I was never counting stars. I was counting who was home.', 1300]],
        choices: [{ say: 'Count them again.', set: 'again' }, { say: 'Look up instead.', set: 'up' }] },
      { t: 'if', flag: 'again', then: [
        { t: 'talk', lines: [['lin', 'One. Two. Three.', 400], ['lin', 'And you. You are home too.', 1300]] },
        { t: 'ending', ending: 'again', card: 'Who is home' }],
        else: [
        { t: 'cine', from: [-3, 1.2, -3], to: [6, 30, 10], dur: 5, lines: [['lin', 'Oh. There. A real one.', 1200], ['lin', 'Hello.', 1400]] },
        { t: 'ending', ending: 'up', card: 'A real one' }] },
      { t: 'talk', lines: [['lin', 'For the real ones. Come back on clear nights.', 600]] },
      { t: 'give', item: 'telescope' },
      { t: 'end' }] },
];

export const questById = id => QUESTS.find(q => q.id === id);
export const npcById = id => NPCS.find(n => n.id === id);
