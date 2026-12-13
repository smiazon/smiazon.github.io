// ============================================================================
//  Quests (2026-12-13, the owner: ten animal friends, ten quests, ten gifts). Data only: the quest engine runs it.
//  Story bible and the why of every beat: data/quests/QUESTS.md.
//
//  Shapes the engine reads
//  NPC: { id, name, species, colour, size (m tall), gait:{walk,run (m/s), style}, call:{kind, lines[], steps (footstep sound), from} ,
//         home:[x,z] where it wanders, bonds:[{id, how}], personality, story (the hidden life, revealed in the quest) }
//  QUEST: { id, title, type:'linear'|'pearls'|'branching', structure, npc, start:[x,z], area, reward, opening, closing, beats:[step] }
//  Colour by type: TYPE_COL.
//  Steps (run in order, each finishes before the next):
//   {t:'talk', lines:[[who, text, delayMs]], choices?:[{say, set, next?}]}  who: npc id, 'miko', or 'p' (a passer-by)
//        delayMs: the pause BEFORE the line (typing time). Miko's lines are short, she is a small dog with a big heart.
//        a choice sets FLAGS[set]=true; next jumps to a step label.
//   {t:'goto', x, z, r, mode:'lead'|'follow'|'free', npc?, label, pace?}  lead: the NPC walks ahead and waits, follow: it trails Miko
//   {t:'sneak', x, z, r, path:[[x,z]...], watch:[{x,z,face(deg),fov(deg),range}], noRun:true, fail:'end'|'retry', failLine}
//   {t:'find', items:[{x,z,r,what}], any?}  a sniff and a little glint, never a map marker
//   {t:'wait', s, line?}
//   {t:'cine', at:[x,z], from:[dx,h,dz], to:[dx,h,dz], dur, lb:true, fov?, move?:{from:[dx,h,dz],to:[dx,h,dz]}, lines?:[[who,text,delay]]}
//        from/to are offsets from at (x,z) with h metres above the ground there. move: the camera ends here (a dolly).
//   {t:'give', item}
//   {t:'if', flag, then:[steps], else:[steps]}
//   {t:'ending', ending, card}  marks which ending this run reached and queues its closing card, then goes on
//   {t:'end', ending?, card?}  the quest is done (the queued card shows after the last cinematic)
//   label?: any step can carry one for a choice's next.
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
    gait: { walk: 1.6, run: 5.2, style: 'bouncy knuckle-walk, hops onto bollards, never walks in a straight line' },
    call: { kind: 'chase', from: 'behind', steps: 'quick pads and a scrabble of claws', lines: ['Hey. Wait a minute.', 'Let me talk to you real quick.', 'You are fast. Okay. Okay.'] },
    home: [278, 112], bonds: [{ id: 'pistache', how: 'found her in a crate at the market, raised her like a little sister' }, { id: 'nonna', how: 'she taught him to sit still for one whole song' }],
    personality: 'Loud, generous, says yes before he hears the question.',
    story: 'Bobo keeps the circle on Quai des Convoyeurs going because his mother left the troop the day he was born. He makes sure no one ever has to sit alone.' },
  { id: 'pistache', name: 'Pistache', species: 'piglet', colour: 0xf2b8b0, size: 0.45,
    gait: { walk: 1.1, run: 3.0, style: 'trotting tip-toe, a little skip every fourth step, nose down' },
    call: { kind: 'sing', from: 'side', steps: 'tiny hard trotters on stone', lines: ['La la la. Oh. Hello.', 'Do you like loud music, or very loud music?'] },
    home: [285.3, -310.4], bonds: [{ id: 'bobo', how: 'her big brother by choice' }, { id: 'remi', how: 'shares her crusts with him every night' }],
    personality: 'Sunny, a little anxious, pretends the anxious part is excitement.',
    story: 'Pistache sneaks into every show on Rue Bonsecours because the night she was saved, a band was playing next door. Music sounds like being safe.' },
  { id: 'sol', name: 'Sol', species: 'iguana', colour: 0x6aa860, size: 0.4,
    gait: { walk: 0.6, run: 2.6, style: 'slow, deliberate, freezes mid-step to think, then darts' },
    call: { kind: 'still', from: 'above', steps: 'a dry scratch on a windowsill', lines: ['Psst. Up here.', 'No, higher.'] },
    home: [-33.8, -25.4], bonds: [{ id: 'tico', how: 'cousins, they have not spoken since last winter' }],
    personality: 'Dry humour, very precise, secretly soft.',
    story: 'Sol was somebody\'s pet in a flat on Saint-Jacques until the heater broke. Now he spends the cold months near the spider, the only one who never asked him to leave.' },
  { id: 'colette', name: 'Colette', species: 'pigeon', colour: 0x9aa0b0, size: 0.3,
    gait: { walk: 0.9, run: 2.0, style: 'head-bob strut, flies short hops ahead and lands looking back' },
    call: { kind: 'flyby', from: 'above', steps: 'wing claps overhead', lines: ['Coo. You there. The dog.', 'Follow the wings.'] },
    home: [475.2, 708.3], bonds: [{ id: 'augustin', how: 'he kept her egg warm when her nest fell' }],
    personality: 'Bossy, theatrical, keeps lists.',
    story: 'Colette watched the Miko mural being painted, every day for a month. She thinks the painter was painting a promise. She has been waiting for the dog on the wall to show up.' },
  { id: 'augustin', name: 'Augustin', species: 'turtle', colour: 0x5a7a4a, size: 0.35,
    gait: { walk: 0.25, run: 0.4, style: 'very slow, stops to look at things, never in a hurry' },
    call: { kind: 'slow', from: 'ahead', steps: 'a soft shell tap on the planks, a long gap, another', lines: ['Hello. Take your time.', 'I have been walking to you for a while.'] },
    home: [346.3, 625.6], bonds: [{ id: 'colette', how: 'hatched her egg under his shell' }, { id: 'lin', how: 'they played cards every Sunday for forty years' }],
    personality: 'Patient, funny in a slow way, forgets nothing.',
    story: 'Augustin is ninety. He once swam the canal to the Five Roses sign to see it lit for the first time. He wants to see it one last time from the same spot, and he knows it will take all afternoon.' },
  { id: 'tico', name: 'Tico', species: 'gecko', colour: 0xe8a040, size: 0.15,
    gait: { walk: 2.0, run: 6.0, style: 'zip, stop, look, zip, sticks to walls' },
    call: { kind: 'whisper', from: 'wall', steps: 'tiny sticky taps up a brick wall', lines: ['Shh. Don\'t look. Keep walking.', 'Okay now look.'] },
    home: [9, 328.9], bonds: [{ id: 'sol', how: 'cousin, wants to make up and does not know how' }],
    personality: 'Nervous energy, loves a plan, talks in whispers even when no one is near.',
    story: 'Tico lost Sol\'s red marble, the only thing Sol kept from his old flat. He has been trying to win it back from the film set crew\'s magpie ever since.' },
  { id: 'lin', name: 'Lin', species: 'panda', colour: 0xf0f0ea, size: 0.9,
    gait: { walk: 0.8, run: 2.2, style: 'heavy rolling waddle, sits down whenever possible' },
    call: { kind: 'sit', from: 'ahead', steps: 'a big soft thump as she sits', lines: ['Oh good. A dog.', 'Could you sit with me a minute.'] },
    home: [78.6, -402.3], bonds: [{ id: 'augustin', how: 'Sunday cards, forty years' }, { id: 'nonna', how: 'her neighbour on Champ-de-Mars' }],
    personality: 'Calm, wry, a little lonely, very good at pretending she is not.',
    story: 'Lin came from far away as a baby and grew up behind glass. She escaped once, on a clear night, only to see stars. She never found them, the city was too bright. She has looked at the sky every night since.' },
  { id: 'pique', name: 'Pique', species: 'hedgehog', colour: 0x8a6a4a, size: 0.2,
    gait: { walk: 0.9, run: 2.4, style: 'shuffling scurry, rolls into a ball when surprised' },
    call: { kind: 'hum', from: 'ground', steps: 'a rustle in leaves and a little sneeze', lines: ['Hm hm hmm.', 'Oh. Do you hear that too.'] },
    home: [2.6, 761.9], bonds: [{ id: 'nonna', how: 'she owes him a song and he never lets her forget' }],
    personality: 'Shy, dreamy, a collector of small sounds.',
    story: 'Pique is losing his hearing. He collects sounds round the art alley to remember them, and he has one left to find, the one he heard on his first night out of the nest.' },
  { id: 'remi', name: 'Rémi', species: 'raccoon kit', colour: 0x8a8a90, size: 0.35,
    gait: { walk: 1.4, run: 4.4, style: 'scampering, hands always busy, stops to check every bin' },
    call: { kind: 'tug', from: 'behind', steps: 'small claws on cardboard', lines: ['Excuse me. You dropped this.', 'Okay you did not drop it. I just wanted to talk.'] },
    home: [-425.9, 321.4], bonds: [{ id: 'pistache', how: 'she shares her crusts' }],
    personality: 'Cheeky, quick, a little thief with a strict honour code.',
    story: 'Rémi gives away everything he finds. He is saving up to buy back the skateboard his big brother left behind when the family moved off the island without him.' },
  { id: 'nonna', name: 'Nonna', species: 'otter', colour: 0x6a4a30, size: 0.6,
    gait: { walk: 1.0, run: 3.2, style: 'slinky lope on land, rolls and floats in water' },
    call: { kind: 'splash', from: 'water', steps: 'wet pats on the quay and a splash', lines: ['Hoo. Hoo. Over here, by the water.', 'Can you kick?'] },
    home: [619.6, -430.8], bonds: [{ id: 'bobo', how: 'taught him to sit through one whole song' }, { id: 'lin', how: 'neighbours' }, { id: 'pique', how: 'owes him a song' }],
    personality: 'Bossy grandma energy, competitive, laughs at her own jokes.',
    story: 'Nonna was the best goalkeeper the piers ever had. Her knees are old now. She wants one more game and is too proud to say so.' },
];

// ---------------------------------------------------------------- the ten quests
export const QUESTS = [
  // ===== LINEAR (amber): quick, bright, big finish
  { id: 'q_bobo', title: 'Pass the Aux', type: 'linear', structure: 'In Medias Res', npc: 'bobo', start: [278, 112], area: 'Bassin Bonsecours pond', reward: 'synth',
    opening: 'Low and close behind Miko, the pond lanterns blurred. A small shape bursts into frame running.',
    closing: 'High over Quai des Convoyeurs, the candle in the circle, the camera drifts out to the water as the song fades.',
    beats: [
      { t: 'cine', at: [278, 112], from: [-3, 0.6, -4], to: [0, 0.5, 0], dur: 2.2, lb: true },
      { t: 'talk', lines: [['bobo', 'Hey. Wait a minute.', 0], ['bobo', 'Let me talk to you real quick.', 900], ['bobo', 'Okay. Breathe, Bobo.', 1400], ['miko', 'Hi?', 700], ['bobo', 'The speaker died. The whole circle is just sitting there in silence.', 1100], ['bobo', 'You have a radio. Bring it. Come on.', 1200]] },
      { t: 'goto', x: 468, z: 101.6, r: 9, mode: 'lead', npc: 'bobo', pace: 'run', label: 'Quai des Convoyeurs' },
      { t: 'cine', at: [468, 101.6], from: [6, 2.4, 6], to: [0, 0.6, 0], dur: 3, lb: true, move: { from: [6, 2.4, 6], to: [2.5, 1.2, 3] }, lines: [['bobo', 'Everybody. This is the dog.', 400]] },
      { t: 'talk', lines: [['bobo', 'Same song we always play. You know the one.', 600], ['bobo', 'Mac Miller. Always Mac.', 900], ['miko', 'I know the one.', 900], ['bobo', 'He always played it for us. Now we play it for him.', 1500]] },
      { t: 'wait', s: 8, line: 'The circle sways.' },
      { t: 'talk', lines: [['bobo', 'Take this. We found two. Keep the music going wherever you are.', 800]] },
      { t: 'give', item: 'synth' },
      { t: 'cine', at: [468, 101.6], from: [2, 1.2, 3], to: [0, 0.6, 0], dur: 5, lb: true, move: { from: [2, 1.2, 3], to: [-10, 14, -18] } },
      { t: 'end', ending: 'one', card: 'Pass the aux' }] },

  { id: 'q_tico', title: 'Red Marble', type: 'linear', structure: 'The Heist (plan, hitch, payoff)', npc: 'tico', start: [9, 328.9], area: 'Flyjin lane', reward: 'laser',
    opening: 'Tight on a brick wall in the Flyjin lane. Something tiny is stuck to it, perfectly still. It blinks.',
    closing: 'Tico on Sol\'s windowsill, the red marble set down between them, both pretending to look at the street.',
    beats: [
      { t: 'cine', at: [9, 328.9], from: [1.2, 1.4, 1.6], to: [0, 1.6, 0], dur: 2.4, lb: true },
      { t: 'talk', lines: [['tico', 'Shh. Don\'t look. Keep walking.', 0], ['tico', 'Okay now look.', 1300], ['tico', 'There is a film set on Rue des Récollets. A magpie lives on the water tower.', 1000], ['tico', 'She has a red marble. It is not hers.', 1100], ['miko', 'Whose is it?', 800], ['tico', 'Tell you after. Walk. Do not run. The guard hates running.', 1200]] },
      { t: 'goto', x: -88, z: 296, r: 6, mode: 'follow', npc: 'tico', label: 'the set\'s back fence' },
      { t: 'sneak', x: -98, z: 300, r: 4, path: [[-88, 296], [-94, 302], [-101, 305], [-98, 300]], watch: [{ x: -104, z: 294, face: 30, fov: 70, range: 9 }], noRun: true, fail: 'end', failLine: 'The guard turns. Set\'s closed for the night.' },
      { t: 'find', items: [{ x: -98, z: 300, r: 2, what: 'a red marble in a nest of tinsel' }] },
      { t: 'talk', lines: [['tico', 'You did it. You walked. So slow. So good.', 500], ['tico', 'It is Sol\'s. I lost it last winter. We have not talked since.', 1400], ['tico', 'This was in the nest too. It makes a dot. Cats go crazy.', 1300]] },
      { t: 'give', item: 'laser' },
      { t: 'goto', x: -33.8, z: -25.4, r: 8, mode: 'follow', npc: 'tico', label: 'Sol\'s windowsill' },
      { t: 'cine', at: [-33.8, -25.4], from: [3, 3.2, 3], to: [0, 3, 0], dur: 4.5, lb: true, lines: [['tico', 'I found it.', 600], ['sol', 'You found it.', 1600]] },
      { t: 'end', ending: 'one', card: 'Red marble' }] },

  { id: 'q_nonna', title: 'Last Keeper', type: 'linear', structure: 'Rule of Three (each round bigger)', npc: 'nonna', start: [619.6, -430.8], area: 'the Grande Roue quay', reward: 'ball',
    opening: 'From the water, a round wet head pops up in the reflection of the wheel. The camera bobs with the waves.',
    closing: 'Nonna in goal on the pier court at dusk, mid-dive, the ball frozen just past her paw. She is laughing.',
    beats: [
      { t: 'cine', at: [619.6, -430.8], from: [-8, 0.4, 0], to: [0, 0.4, 0], dur: 2.6, lb: true },
      { t: 'talk', lines: [['nonna', 'Hoo. Hoo. Over here, by the water.', 0], ['nonna', 'Can you kick?', 900], ['miko', 'I can run.', 800], ['nonna', 'Same thing when you are short. Three tests. Come.', 1100]] },
      { t: 'goto', x: 629.8, z: -304.2, r: 10, mode: 'lead', npc: 'nonna', label: 'the big top' },
      { t: 'talk', lines: [['nonna', 'Test one. Get past the tallest man in the world.', 400], ['p', 'Go on then, little one.', 1300]] },
      { t: 'goto', x: 625, z: -296, r: 3, mode: 'free', label: 'between his legs' },
      { t: 'talk', lines: [['nonna', 'Ha. Test two. The court.', 500]] },
      { t: 'goto', x: 498.8, z: -316.6, r: 8, mode: 'lead', npc: 'nonna', pace: 'run', label: 'the pier court' },
      { t: 'talk', lines: [['nonna', 'Test three. Score on me.', 400], ['nonna', 'Do not go easy. I will know.', 1200]] },
      { t: 'give', item: 'ball' },
      { t: 'find', items: [{ x: 498.8, z: -322, r: 2, what: 'the goal' }] },
      { t: 'cine', at: [498.8, -322], from: [-4, 0.5, 3], to: [0, 0.6, 0], dur: 3.2, lb: true, lines: [['nonna', 'There it is.', 600], ['nonna', 'I have not played in years. Keep the ball. Come back and beat me again.', 1400]] },
      { t: 'end', ending: 'one', card: 'Last keeper' }] },

  { id: 'q_remi', title: 'Two Wheels Short', type: 'linear', structure: 'Ticking Clock (gentle)', npc: 'remi', start: [-425.9, 321.4], area: 'Square-Victoria metro', reward: 'skateboard',
    opening: 'Down the metro stairs, a striped tail disappears round the Art Nouveau rail. The camera follows it out into daylight.',
    closing: 'Rémi on the board, too small for it, rolling down Rue Sainte-Hélène under the fire lamps, Miko running beside.',
    beats: [
      { t: 'cine', at: [-425.9, 321.4], from: [0, 3, 8], to: [0, 1, 0], dur: 2.4, lb: true },
      { t: 'talk', lines: [['remi', 'Excuse me. You dropped this.', 0], ['miko', 'That is a bottle cap.', 900], ['remi', 'Okay you did not drop it. I just wanted to talk.', 900], ['remi', 'A man on Sainte-Hélène sells old boards. He closes when the lamps are lit.', 1300], ['remi', 'I have the caps. I need legs. Yours are long.', 1100]] },
      { t: 'goto', x: -71.8, z: 400.7, r: 10, mode: 'follow', npc: 'remi', pace: 'run', label: 'Rue Sainte-Hélène before the lamps' },
      { t: 'talk', lines: [['p', 'Bottle caps. Sure. Why not.', 600], ['remi', 'This one was my brother\'s. He left it when they moved. I knew it by the sticker.', 1600]] },
      { t: 'give', item: 'skateboard' },
      { t: 'cine', at: [-71.8, 400.7], from: [0, 1.0, -10], to: [0, 0.6, 4], dur: 5, lb: true, move: { from: [0, 1.0, -10], to: [0, 2.0, 10] }, lines: [['remi', 'You keep it. I just wanted to ride it once.', 1200]] },
      { t: 'end', ending: 'one', card: 'Two wheels short' }] },

  // ===== STRING OF PEARLS (sea glass): a main thread, side beads that come back to it
  { id: 'q_colette', title: 'The Dog on the Wall', type: 'pearls', structure: 'Bookending (circular frame)', npc: 'colette', start: [475.2, 708.3], area: 'the quiet edge by Silo No. 5', reward: 'camera',
    opening: 'The silo from below, grey and huge. A single pigeon lands on the rail in the foreground and looks straight down the lens.',
    closing: 'The same rail, the same framing. Now a fresh polaroid is tucked behind it, still waking up: Colette and Miko in front of the mural.',
    beats: [
      { t: 'cine', at: [475.2, 708.3], from: [0, 0.8, -6], to: [0, 30, 20], dur: 3, lb: true },
      { t: 'talk', lines: [['colette', 'Coo. You there. The dog.', 0], ['colette', 'You look like someone. Turn your head. Other way.', 1300], ['miko', 'Like who?', 800], ['colette', 'Follow the wings.', 1000]] },
      { t: 'goto', x: 468.7, z: 1004.7, r: 18, mode: 'lead', npc: 'colette', label: 'Silo No. 5' },
      { t: 'cine', at: [468.7, 1004.7], from: [0, 1.2, -40], to: [0, 18, 0], dur: 4.5, lb: true, move: { from: [0, 1.2, -40], to: [0, 6, -26] }, lines: [['colette', 'You.', 1500]] },
      { t: 'talk', lines: [['colette', 'I watched them paint you. Thirty days. I thought you would come.', 600], ['colette', 'The painter left things round the port. Help me get them back.', 1300]] },
      { t: 'find', any: false, items: [{ x: 346.3, z: 625.6, r: 10, what: 'a paint-stiff cap at the Bota Bota market' }, { x: 303.6, z: 210.5, r: 8, what: 'a brush under the BONJOUR letters' }, { x: 2.6, z: 761.9, r: 8, what: 'a sketch pinned in the art alley' }] },
      { t: 'goto', x: 468.7, z: 1004.7, r: 18, mode: 'free', label: 'back to the mural' },
      { t: 'talk', lines: [['colette', 'The sketch. Look at the corner.', 500], ['colette', 'It says for the dog who comes to look.', 1600], ['colette', 'It was never a promise for me. It was for you. I just got to wait for it.', 1500], ['colette', 'The painter left a camera too. Take one of us. Then it is real.', 1300]] },
      { t: 'give', item: 'camera' },
      { t: 'cine', at: [475.2, 708.3], from: [0, 0.8, -6], to: [0, 30, 20], dur: 4, lb: true },
      { t: 'end', ending: 'one', card: 'The dog on the wall' }] },

  { id: 'q_augustin', title: 'The Long Walk to Five Roses', type: 'pearls', structure: 'Kishotenketsu (no conflict, a twist of view)', npc: 'augustin', start: [346.3, 625.6], area: 'Bota Bota market', reward: 'kite',
    opening: 'A wide still frame of the market. Everything moves except one small green dome at the bottom. Hold until the dome moves.',
    closing: 'Night. Five Roses lit red over the canal. In the bottom of the frame a turtle and a dog, side by side, very small.',
    beats: [
      { t: 'cine', at: [346.3, 625.6], from: [10, 4, -10], to: [0, 0.3, 0], dur: 4, lb: true },
      { t: 'talk', lines: [['augustin', 'Hello. Take your time.', 0], ['augustin', 'I have been walking to you for a while.', 2000], ['miko', 'Since when?', 1000], ['augustin', 'Since lunch.', 1800], ['augustin', 'I want to see the Five Roses sign light up. From the water side. Will you walk with me.', 1800]] },
      { t: 'goto', x: 475.2, z: 708.3, r: 10, mode: 'lead', npc: 'augustin', pace: 'slow', label: 'the quiet edge' },
      { t: 'talk', lines: [['augustin', 'The baby monkeys read that book every week. They never finish it. Good.', 900], ['augustin', 'Some things should not end.', 1700]] },
      { t: 'find', items: [{ x: 461, z: 1180, r: 10, what: 'a flat stone for a rest' }] },
      { t: 'talk', lines: [['augustin', 'Colette was an egg on this pier. Her nest fell. I sat on her for nineteen days.', 900], ['augustin', 'She thinks I was being kind. I was just slow.', 1800]] },
      { t: 'goto', x: 430, z: 1360, r: 12, mode: 'lead', npc: 'augustin', pace: 'slow', label: 'under Five Roses' },
      { t: 'wait', s: 6, line: 'The sky goes blue.' },
      { t: 'talk', lines: [['augustin', 'Last time I came here I swam. I was the fastest thing in the canal.', 900], ['augustin', 'I did not see anything. I was too fast.', 1800], ['augustin', 'Today I saw the market, the book, the stone, the pier. And you.', 1800], ['augustin', 'Take this. Old friend left it in my shell. Go fast sometimes. Not always.', 1600]] },
      { t: 'give', item: 'kite' },
      { t: 'cine', at: [461.9, 1403.6], from: [-80, 4, -60], to: [0, 100, 0], dur: 7, lb: true, move: { from: [-80, 4, -60], to: [-90, 12, -70] } },
      { t: 'end', ending: 'one', card: 'Slow is a way of seeing' }] },

  { id: 'q_pique', title: 'The Last Sound', type: 'pearls', structure: 'Chekhov\'s Mundanity', npc: 'pique', start: [2.6, 761.9], area: 'the art alley', reward: 'recorder',
    opening: 'Fairy lights in the art alley, out of focus. A small sneeze. The focus pulls down to a hedgehog under a bench, ears up.',
    closing: 'By the water source, Pique with his face against the recorder, feeling it buzz. Miko plays one note. He closes his eyes.',
    beats: [
      { t: 'cine', at: [2.6, 761.9], from: [3, 2.5, 3], to: [0, 0.2, 0], dur: 3, lb: true },
      { t: 'talk', lines: [['pique', 'Hm hm hmm.', 0], ['pique', 'Oh. Do you hear that too.', 1200], ['miko', 'Hear what?', 900], ['pique', 'Nothing. That is the problem.', 1400], ['pique', 'I keep sounds. In here. I need three more before they go quiet.', 1600]] },
      { t: 'find', items: [{ x: -71.8, z: 400.7, r: 10, what: 'the crackle of the fire lamps' }, { x: 9, z: 328.9, r: 6, what: 'the hum of the Flyjin sign' }, { x: 120.1, z: 356.4, r: 10, what: 'glasses clinking at Gibby\'s' }] },
      { t: 'talk', lines: [['pique', 'That one. And that one. Thank you.', 600], ['pique', 'There was a sound on my first night. A whistle on the water. Low.', 1500]] },
      { t: 'goto', x: 92.7, z: 972.3, r: 8, mode: 'follow', npc: 'pique', label: 'the source' },
      { t: 'talk', lines: [['pique', 'It is a flute. The kids by the lock play it every evening. I thought it was a boat.', 900], ['pique', 'You carried my sounds all night. The things on the ground, the clinks, the hum.', 1700], ['pique', 'They are not leaving me. I can feel them. Like this.', 1500]] },
      { t: 'give', item: 'recorder' },
      { t: 'cine', at: [92.7, 972.3], from: [1.4, 0.5, 1.4], to: [0, 0.2, 0], dur: 5, lb: true, lines: [['pique', 'Play it low.', 900]] },
      { t: 'end', ending: 'one', card: 'The last sound' }] },

  // ===== BRANCHING (lilac): the deepest, choices change the ending
  { id: 'q_pistache', title: 'Backstage at Bonsecours', type: 'branching', structure: 'Rashomon (three tellings of one night)', npc: 'pistache', start: [285.3, -310.4], area: 'Rue Saint-Amable artists\' market', reward: 'smiphone',
    opening: 'Through the legs of easels, a pink snout and the hum of a song. The camera slides along the paintings until it finds her.',
    closing: 'From the stage, over the band, out into the crowd. Pistache on Bobo\'s shoulders, or alone and brave, as you chose.',
    beats: [
      { t: 'cine', at: [285.3, -310.4], from: [-6, 0.4, 0], to: [0, 0.3, 0], dur: 3, lb: true },
      { t: 'talk', lines: [['pistache', 'La la la. Oh. Hello.', 0], ['pistache', 'Do you like loud music, or very loud music?', 1100], ['miko', 'Very loud.', 900], ['pistache', 'Domo is playing on Bonsecours. I lost my ticket. A ticket is a phone with a picture on it.', 1500], ['pistache', 'Everyone says a different thing happened to it.', 1200]] },
      { t: 'talk', lines: [['p', 'A pig had a phone? I saw a pig drop something by the lanterns on Saint-Vincent.', 600]] },
      { t: 'goto', x: 296, z: -256, r: 9, mode: 'follow', npc: 'pistache', label: 'Rue Saint-Vincent' },
      { t: 'talk', lines: [['bobo', 'I took it. Okay. To keep it safe. She was shaking.', 500], ['bobo', 'She went to a show alone last year and froze at the door. I did not want that again.', 1600]] },
      { t: 'talk', lines: [['pistache', 'He told you that? That is not what happened.', 900], ['pistache', 'I did not freeze. I heard my old crate in the bass. The one from the market.', 1700], ['pistache', 'He thinks I am scared of music. I am scared of how much I love it.', 1600]],
        choices: [{ say: 'Go with Bobo.', set: 'together' }, { say: 'You can go alone.', set: 'alone' }, { say: 'Ask what she wants.', set: 'ask' }] },
      { t: 'goto', x: 239, z: -679, r: 14, mode: 'lead', npc: 'pistache', pace: 'run', label: 'the DIY show on Bonsecours' },
      { t: 'if', flag: 'together', then: [
        { t: 'cine', at: [239, -679], from: [0, 3, 8], to: [0, 1.4, -2], dur: 5, lb: true, lines: [['bobo', 'Up you go.', 800], ['pistache', 'I can see everything.', 1500]] },
        { t: 'ending', ending: 'together', card: 'On his shoulders' }],
        else: [{ t: 'if', flag: 'alone', then: [
          { t: 'cine', at: [239, -679], from: [0, 0.5, 6], to: [0, 0.4, 0], dur: 5, lb: true, lines: [['pistache', 'I am going in.', 900], ['bobo', 'She went in.', 2200]] },
          { t: 'ending', ending: 'alone', card: 'Through the door' }],
          else: [
          { t: 'talk', lines: [['pistache', 'What I want.', 800], ['pistache', 'I want to hear it from outside first. With you. Then go in.', 1700]] },
          { t: 'wait', s: 10, line: 'The bass comes through the wall.' },
          { t: 'cine', at: [239, -679], from: [5, 1, 5], to: [0, 0.4, 0], dur: 5, lb: true, lines: [['pistache', 'Okay. Now.', 900]] },
          { t: 'ending', ending: 'asked', card: 'Outside first' }] }] },
      { t: 'talk', lines: [['pistache', 'The phone. It is yours. Take pictures of the loud things for me.', 800]] },
      { t: 'give', item: 'smiphone' },
      { t: 'end' }] },

  { id: 'q_sol', title: 'The Spider Who Stayed', type: 'branching', structure: 'Unreliable Narrator', npc: 'sol', start: [-33.8, -25.4], area: 'Place d\'Armes', reward: 'bubbles',
    opening: 'Looking up at a window on Place d\'Armes. A green tail hangs from the sill like a scarf. It does not move. Then the head turns.',
    closing: 'The web over Rue Saint-Antoine at dawn, dew on every thread. Under it, Sol and the spider, sharing the warm vent, or Sol walking away with Tico.',
    beats: [
      { t: 'cine', at: [-33.8, -25.4], from: [0, 1, 6], to: [0, 5, 0], dur: 3, lb: true },
      { t: 'talk', lines: [['sol', 'Psst. Up here.', 0], ['sol', 'No, higher.', 1100], ['sol', 'There is a monster on Saint-Antoine. Eight legs. Ate my whole winter.', 1400], ['sol', 'I need a brave witness. You look brave. Mostly.', 1300]] },
      { t: 'goto', x: -181.5, z: 41.7, r: 14, mode: 'follow', npc: 'sol', pace: 'slow', label: 'the web on Saint-Antoine' },
      { t: 'cine', at: [-181.5, 41.7], from: [0, 0.6, -16], to: [0, 10, 0], dur: 5, lb: true, move: { from: [0, 0.6, -16], to: [0, 3, -9] } },
      { t: 'talk', lines: [['p', 'Every winter that lizard sleeps on the vent under the web. She spins over him so the snow can\'t land.', 800]] },
      { t: 'find', items: [{ x: -181.5, z: 46, r: 3, what: 'a warm grate, with a lizard-sized bare patch' }] },
      { t: 'talk', lines: [['sol', 'Fine. She did not eat my winter. She is my winter.', 900], ['sol', 'I say monster so nobody thinks I need anyone.', 1700], ['sol', 'Tico wants to make up. He sent a marble. I do not know what to do.', 1500]],
        choices: [{ say: 'Stay with her.', set: 'stay' }, { say: 'Go find Tico.', set: 'tico' }] },
      { t: 'if', flag: 'stay', then: [
        { t: 'cine', at: [-181.5, 41.7], from: [2, 0.4, -3], to: [0, 6, 0], dur: 5, lb: true, lines: [['sol', 'Thank you. For staying, I mean. Both of you.', 1200]] },
        { t: 'ending', ending: 'stay', card: 'Who stayed' }],
        else: [
        { t: 'goto', x: 9, z: 328.9, r: 8, mode: 'lead', npc: 'sol', label: 'Flyjin lane' },
        { t: 'cine', at: [9, 328.9], from: [3, 2, 3], to: [0, 1.5, 0], dur: 5, lb: true, lines: [['tico', 'Hi.', 900], ['sol', 'Hi.', 1800], ['tico', 'Want to see the web together.', 1400]] },
        { t: 'ending', ending: 'tico', card: 'Who came back' }] },
      { t: 'talk', lines: [['sol', 'The spider makes these from dew. I make them from soap. Here.', 800]] },
      { t: 'give', item: 'bubbles' },
      { t: 'end' }] },

  { id: 'q_lin', title: 'Stars over Champ-de-Mars', type: 'branching', structure: 'Reverse Bookend (the ending shot opens it)', npc: 'lin', start: [78.6, -402.3], area: 'the silent cinema on Champ-de-Mars', reward: 'telescope',
    opening: 'Black. Then a single star. Pull back: it is the 2001 screen on Champ-de-Mars, and a panda sitting alone in front of it.',
    closing: 'From the Clock Tower roof, the real sky. Pull back past the telescope to Lin and Miko, two black shapes, and the city light below.',
    beats: [
      { t: 'cine', at: [78.6, -402.3], from: [0, 2, 12], to: [0, 4, -6], dur: 4, lb: true, move: { from: [0, 4, 2], to: [0, 2, 12] } },
      { t: 'talk', lines: [['lin', 'Oh good. A dog.', 0], ['lin', 'Could you sit with me a minute.', 1400], ['miko', 'Okay.', 900], ['lin', 'These are not real stars. Real ones are too shy for this city.', 1700], ['lin', 'I ran away once to see them. I got as far as a bus stop.', 1800]],
        choices: [{ say: 'Let\'s go look.', set: 'look' }, { say: 'Sit a while.', set: 'sit' }] },
      { t: 'if', flag: 'sit', then: [
        { t: 'wait', s: 12, line: 'The film plays on.' },
        { t: 'talk', lines: [['lin', 'Augustin says the Clock Tower turns its lights off at midnight.', 900], ['lin', 'Okay. Let\'s go look.', 1600]] }] },
      { t: 'goto', x: 222.4, z: -393.2, r: 10, mode: 'lead', npc: 'lin', label: 'Place Jacques-Cartier' },
      { t: 'talk', lines: [['lin', 'Bright, bright, bright. Everyone wants to be seen here.', 800]] },
      { t: 'goto', x: 850.6, z: -848.4, r: 14, mode: 'lead', npc: 'lin', label: 'the Clock Tower' },
      { t: 'talk', lines: [['augustin', 'Took you long enough.', 600], ['lin', 'You are slower than me.', 1300], ['augustin', 'I took the bus.', 1500], ['augustin', 'Forty years of cards and she never told me why she looks up. I found her a telescope anyway.', 1800]],
        choices: [{ say: 'Tell him why.', set: 'tell' }, { say: 'Just look.', set: 'quiet' }] },
      { t: 'wait', s: 4, line: 'Midnight. The lights go out.' },
      { t: 'if', flag: 'tell', then: [
        { t: 'talk', lines: [['lin', 'I grew up behind glass. The ceiling was painted with stars. I wanted to know if they were real.', 900], ['augustin', 'And.', 2200], ['lin', 'They are better.', 1500]] },
        { t: 'cine', at: [850.6, -848.4], from: [-4, 46, -4], to: [0, 120, -60], dur: 7, lb: true, move: { from: [-4, 46, -4], to: [-30, 60, 40] } },
        { t: 'ending', ending: 'told', card: 'Better than the ceiling' }],
        else: [
        { t: 'cine', at: [850.6, -848.4], from: [-4, 46, -4], to: [0, 120, -60], dur: 8, lb: true, lines: [['lin', 'Oh.', 3000]] },
        { t: 'ending', ending: 'quiet', card: 'Oh' }] },
      { t: 'talk', lines: [['lin', 'Keep it. I will borrow it every clear night. Bring snacks.', 800]] },
      { t: 'give', item: 'telescope' },
      { t: 'end' }] },
];

export const questById = id => QUESTS.find(q => q.id === id);
export const npcById = id => NPCS.find(n => n.id === id);
