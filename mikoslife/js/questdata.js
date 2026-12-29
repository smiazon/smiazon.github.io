// ============================================================================
//  Quests (2026-12-13, the owner: animal friends, quests, gifts; six of them since 2026-12-25). Data only: the quest engine (quests.js) runs it, the
//  small activities are js/questplay.js. Story bible: data/quests/QUESTS.md.
//  Round 2 (2026-12-13, the owner: "the quest lines dont make any sense ... make the quest lines have activities ... not related to
//  the map, make it more personal to the animals ... a hook story and a mindblowing clever part ... make it obvious what to do"):
//  every story is a small want of the friend's own, two to four things to do with your paws, one turn at the end that changes it all.
//
//  Round 4 (2026-12-28, the owner: "make it follow a deep story narrative ... each mission should be unique and fun"): one thread through them all.
//  Emily dropped a blue mitten this morning. Miko carries it home. It smells of them, and every friend needs a bit of the wool, so it gets
//  shorter all day (quests.js wool). Everybody she meets keeps a place for somebody who is late. Each one has its own game (questgames.js),
//  its own drawing at the end (questart.js) and a page in the sketchbook (questbook.js).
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
//   {t:'wool', lines?} she gives a row of the mitten  {t:'night'} the sky goes over to dark  {t:'think', name, s} a drawn thought
//   cine also takes rel:true (her own frame: [right, up, ahead]) and on:'npc' (round the friend)
//   {t:'if', flag, then, else}  {t:'ending', ending, card}  {t:'end', ending?, card?}
// ============================================================================

export const TYPE_COL = { linear: '#ffb547', pearls: '#7fd6c2', branching: '#c48cff' };/* warm amber: quick joy, sea glass: a string of pearls, lilac: the deep ones */

export const ITEMS = {
  synth: { name: 'Mini synth', slot: 'tool', solo: false, note: 'Two octaves, warm and a bit wobbly. Plays with the radio.' },
  skateboard: { name: 'Skateboard', slot: 'tool', solo: true, note: 'Low, slow and very proud of itself.' },
  camera: { name: 'Polaroid camera', slot: 'tool', solo: true, note: 'Ten shots a pack. Each one slides out and wakes up slowly.' },
  recorder: { name: 'Recorder flute', slot: 'tool', solo: true, note: 'Hold space to breathe, keys for the notes. C major.' },
  smiphone: { name: 'Smiphone', slot: 'tool', solo: false, note: 'Your friends have the number. The map, photos and games too.' },
  lantern: { name: 'Lantern', slot: 'tool', solo: true, note: 'A warm little light for the dark bits.' },
  telescope: { name: 'Telescope', slot: 'tool', solo: true, note: 'Brass, folding, a little dented. Sees far.' },
};

// ---------------------------------------------------------------- the ten friends
/* (2026-12-14, the owner approved revised stories: each friend's want, its activities and its turn rewritten to tell exactly that story.
   And "make the dialogue slower ... simpler ... more human ... unique pauses, like ugh..": short everyday lines, each friend its own
   fillers, a | in a line is a held breath (quests.js say), and the things to do spread further apart) */
export const NPCS = [
  { id: 'pistache', name: 'Pistache', species: 'piglet', colour: 0xf2b8b0, size: 0.45,
    gait: { walk: 1.1, run: 3.0, style: 'trotting tip-toe, a little skip every fourth step' },
    call: { kind: 'sing', from: 'side', steps: 'tiny trotters', lines: ['Oink! Not the red one!', 'Red is for bass. Bass is for feelings.'] },
    home: [285.3, -310.4], bonds: [{ id: 'remi', how: 'gets his crusts' }],
    personality: 'Nervous, tidy, always at a hundred percent battery.',
    story: 'Pistache\'s people moved somewhere that doesn\'t take pigs. He kept his phone charged every night in case they called. They did.' },
  { id: 'sol', name: 'Sol', species: 'iguana', colour: 0x6aa860, size: 0.4,
    gait: { walk: 0.6, run: 2.6, style: 'slow, freezes mid-step to think, then darts' },
    call: { kind: 'still', from: 'above', steps: 'a dry scratch', lines: ['Hsst. Low to the cobbles, hound.', 'Did you hear it too?'] },
    home: [-33.8, -25.4], bonds: [{ id: 'pique', how: 'likes the humming, won\'t say so' }],
    personality: 'Dry, precise, terrified. Would like that kept between you.',
    story: 'Sol was scared of the thing in the wall for three weeks. It was an old blind rat, keeping his wife\'s side of the blanket warm. She works nights.' },
  { id: 'colette', name: 'Colette', species: 'pigeon', colour: 0x9aa0b0, size: 0.3,
    gait: { walk: 0.9, run: 2.0, style: 'head-bob strut, short hops ahead' },
    call: { kind: 'flyby', from: 'above', steps: 'wing claps', lines: ['Cooh! You. The long dog.', 'I need a colour. It\'s urgent.'] },
    home: [352, 232], bonds: [{ id: 'lin', how: 'reads her the weather' }],
    personality: 'Dramatic, bossy, up since four. Never says she is worried. Says she is busy.',
    story: 'Colette\'s youngest was born blind. She tells him the colours every morning, and she thought she was bad at it.' },
  { id: 'lin', name: 'Lin', species: 'panda', colour: 0xf0f0ea, size: 0.9,
    gait: { walk: 0.8, run: 2.2, style: 'heavy rolling waddle, sits whenever possible' },
    call: { kind: 'sit', from: 'ahead', steps: 'a big soft thump', lines: ['Oh, good. A dog.', 'Dogs can sit. Come and sit.'] },
    home: [78.6, -402.3], bonds: [{ id: 'colette', how: 'gets the weather from her' }],
    personality: 'Big, slow, wry. Complains about lightbulbs so nobody asks about the rest.',
    story: 'Lin and her sister shared a room with one window. Now there is an ocean in it. The sky is the last ceiling they still share.' },
  { id: 'pique', name: 'Pique', species: 'hedgehog', colour: 0x8a6a4a, size: 0.2,
    gait: { walk: 0.9, run: 2.4, style: 'shuffling scurry, rolls into a ball when surprised' },
    call: { kind: 'hum', from: 'ground', steps: 'a rustle and a little sneeze', lines: ['S-sorry. Am I in your way?', 'Do you hear that horn?'] },
    home: [-94, 540], bonds: [{ id: 'sol', how: 'hums under his wall' }],
    personality: 'Shy, polite to lampposts. Plays every song but one to the end.',
    story: 'Pique left the last note of the song empty for the cat who used to purr it. He kept the space for four winters.' },
  { id: 'remi', name: 'Rémi', species: 'raccoon kit', colour: 0x8a8a90, size: 0.35,
    gait: { walk: 1.4, run: 4.4, style: 'scampering, hands always busy' },
    call: { kind: 'tug', from: 'behind', steps: 'small claws on cardboard', lines: ['Whoa, whoa. Watch the paws, kid.', 'You\'re standing on a business.'] },
    home: [22, 452], bonds: [{ id: 'pistache', how: 'shares his crusts with him' }],
    personality: 'Fast talker, soft middle. Runs a delivery route for one customer.',
    story: 'Rémi\'s mum had the pie shop, till the cold got into her hands and she moved south. Every Friday he still carries the boxes to her bench. There is a train on Thursday. He looked.' },
];

// ---------------------------------------------------------------- the eight stories (the ninth is the way home, js/story.js)
/* (2026-12-25, the owner's story brief: six core friends, "deeper in lore and more emotionally gutting", casual, funny, a bit defensive, painfully honest.
   The person in the scene ('p') speaks the way this town's people do: a line of poetry. 2026-12-28: each has its own game now, and the blue mitten goes
   through all of them. Nobody died: everybody here is only waiting for somebody who is late) */
import { heightAt } from './world.js';
/* two on a bench: the friend, then her, up on the seat and looking the same way */
const seat = (a, b, up, yaw) => ({ q, dog, place, friend, setMode }) => { const y = heightAt(b[0], b[1]) + up, f = friend(q.npc); place(q.npc, a[0], a[1], y); setMode(q.npc, 'wait'); if (f) f.yaw = yaw; dog.pos.set(b[0], y, b[1]); dog.yaw = yaw; dog.speed = 0; };
export const QUESTS = [
  // ===== the first one: no friend and no words. It finds her by itself, once she is out
  { id: 'q_mitten', title: 'One Mitten', type: 'linear', goal: 'The mitten', who: '', reward: '',
    story: 'It was on the snow this morning. It smells like both of them.',
    hook: 'Something blue, on the wind.', turn: 'It always gets away. It comes when she stops.',
    beats: [
      { t: 'play', kind: 'wind', nosed: true, goal: 'Something blue', think: 'stay', nudge: 'It runs when you run' },
      { t: 'do', set: true, fn: ({ RUN }) => { RUN.mitOn = true; } },
      { t: 'cine', rel: true, from: [0.95, 0.62, 1.5], to: [0, 0.5, 0.12], move: { from: [1.3, 0.8, 1.9], to: [0.75, 0.55, 1.2] }, dur: 3.4, think: 'two', thinkS: 3 },
      { t: 'cine', rel: true, from: [-1.7, 0.7, -2.3], to: [0, 0.6, 2.4], move: { from: [-1.5, 0.6, -1.8], to: [-1.9, 1.1, -3.1] }, dur: 3.2, think: 'cold', thinkS: 3, ease: 1.1 },
      { t: 'end', ending: 'one', card: 'It smells like them' }] },

  // ===== LINEAR (amber): starts by itself when you walk near
  { id: 'q_remi', title: 'Pie Night', type: 'linear', auto: true, npc: 'remi', start: [28, 451], goal: 'Rémi\'s corner', reward: 'skateboard',
    lead: 'Burnt sugar, by the bakery.',
    hook: 'It\'s a delivery route. Fridays only. Five pies.', turn: 'The customer is his mum. She moved south in February, and asked him to come. He said "in a minute".',
    beats: [
      { t: 'cine', from: [2.6, 1.0, 2.4], to: [0, 0.4, 0], dur: 2.4 },
      { t: 'talk', lines: [['remi', 'Whoa, whoa. Watch the paws, kid. That\'s a business you\'re standing on.', 0], ['miko', 'It\'s a cardboard box.', 1300], ['remi', 'It\'s a delivery route. Fridays only. Five pies. Burnt sugar on top, on purpose.', 1300], ['remi', 'You\'ve got a flat back. Don\'t move.', 1500]] },
      { t: 'play', kind: 'stack', n: 5, x: 312.9, z: 419.4, via: [[283.5, 461.5], [306.5, 429.5]], viaLabel: 'Over the rails', down: [314.1, 0.5, 420.2, 1.73], keep: true, set: true, pace: 3.6, goal: 'Keep them up, keep them warm', label: 'The bench by the water', nudge: 'Wide turns. The boxes lean.',
        oops: ['Got it. Nobody saw.', 'Wide turns, kid. You\'re not a cat.', 'That one was always a bit flat.'], vent: 'Oh, nice. Warm feet, warm pies.', gullLine: 'Gull. There\'s a gull on the pies.', cold: 'Cold. She hates cold. Again, from the grate.',
        walk: [[0.1, 'One customer. Very picky.'], [0.6, 'Same road, every Friday. It\'s shorter with a dog.'], [0.87, 'Slow, now. She likes to look at the boats.']] },
      { t: 'talk', lines: [['remi', 'Here\'s good. Leave a gap.', 500], ['miko', 'Who\'s it for?', 1300], ['remi', '...', 1300], ['remi', 'Nobody\'s coming.', 1700], ['remi', 'It\'s my mum\'s shop. The cold got into her hands. So in February she took the train south.', 1800], ['remi', 'She said, come with me. I said, in a minute.', 2000], ['remi', 'She\'d sit right there. Shoes off. She\'d say, eat, it\'s getting cold.', 2000], ['remi', 'I said it then, too.', 1900], ['miko', 'Can I sit?', 1500], ['remi', 'Not there.| Here. Other side.', 1700]] },
      { t: 'do', set: true, fn: seat([313.63, 416.94], [313.98, 419.11], 0.5, 1.73) },
      { t: 'cine', at: [313.8, 418.1], solo: true, from: [-4.6, 1.5, 0.7], to: [2, 0.75, 0.25], move: { from: [-4.8, 1.5, 0.75], to: [-3.9, 1.35, 0.6] }, dur: 7, lines: [['', 'The boxes are warm. The bench is not.', 2200]], ease: 1.2 },
      { t: 'talk', side: [1, -0.15], lines: [['remi', 'What\'s that on your neck?', 500], ['miko', 'A mitten. Somebody\'s hand is cold.', 1400], ['remi', 'Huh. So you\'ve got a delivery too.', 1700], ['remi', '...', 1300], ['remi', 'I could post her one of these. It\'d get there cold.', 1800], ['miko', 'Tie it with this.', 1500]] },
      { t: 'wool' },
      { t: 'talk', lines: [['remi', 'Burnt sugar, going south. She\'ll laugh so hard.', 500], ['remi', 'There\'s a train on Thursday. I\'m not saying anything. I just looked.', 2000], ['remi', 'Okay. Eat one. It\'s getting cold.', 1900], ['miko', 'In a minute.', 1900], ['remi', '...', 1700], ['remi', 'Ha.', 1400], ['remi', 'Take my wheels. They squeak, but they go.', 1900]] },
      { t: 'give', item: 'skateboard' },
      { t: 'end', ending: 'one', card: 'In a minute' }] },

  // ===== STRING OF PEARLS (sea glass): talk to start, one thread with beads along it
  { id: 'q_colette', title: 'First Morning', type: 'pearls', npc: 'colette', start: [364, 238], goal: 'Colette', reward: 'camera',
    lead: 'A pigeon by the big pier is shouting about red.',
    hook: 'Three colours. Loud ones. Not pigeon grey.', turn: 'Her youngest was born blind. He does not need photos, he needs somebody who knows the world by nose.',
    offer: [['colette', 'Cooh! You. The long dog. Are you busy? No. Good.', 0], ['colette', 'I need three colours. By this morning. It\'s urgent.', 1500], ['colette', 'Loud ones. Not wet brick, darling. I have wet brick at home.', 1600]],
    beats: [
      { t: 'talk', lines: [['colette', 'Here. My camera. Yes, mine. I found it, so it\'s mine.', 400], ['miko', 'What\'s it for?', 1200], ['colette', 'It\'s for| somebody. Go. Coo. Go.', 1500]] },
      { t: 'play', kind: 'snaps', goal: 'Three loud colours', nudge: 'Orange sleeps, red floats, pink walks', things: [
        { how: 'cat', p: [26, 3], name: 'Something orange', cap: 'Orange', near: 'Orange. Asleep. It mustn\'t see you move.', miss: ['It saw you. Big ears, darling.', 'It runs, you run. Nobody gets a photo.'], after: 'Orange. With teeth. Good.' },
        { how: 'balloon', p: [58, -5], name: 'Something red', cap: 'Red', near: 'Red! It comes down when the wind lets go. Wait.', high: 'Too high. It\'s showing off.', after: 'Look at it. No shame at all.' },
        { how: 'walk', p: [-34, -10], to: [14, -13], name: 'Something pink', cap: 'Pink', near: 'Pink. And it\'s leaving. Get in front of it!', behind: 'That\'s a very nice photo of a coat.', after: 'Yes! That one sings.' }] },
      { t: 'talk', lines: [['colette', 'Three. You got three.', 400], ['colette', 'He\'s up on the roof. He likes the wind. Come on.', 1600]] },
      { t: 'play', kind: 'scene', look: 'nest', x: 408.6, z: 263.8, up: 6.655, face: -1.7, keep: true, set: true },/* (2026-12-26, the owner's brief: "then reunite at the Grand Quai roof park") */
      { t: 'goto', x: 408.6, z: 263.8, up: 6.655, r: 3, mode: 'free', label: 'Up to the roof park' },
      { t: 'talk', side: [1, 0.13], marks: { abs: 1, dog: [408.5, 264.9], npc: [408.5, 262.65], look: [408.6, 263.8] }, lines: [['colette', 'Put them down. One, two, three. In front of him.', 500], ['colette', 'Look, little one. Look what the dog brought.', 1500], ['p', 'Peep.', 1200], ['miko', 'He\'s facing the wrong way.', 1500], ['colette', '...', 1600], ['colette', 'No.| He isn\'t.', 1900], ['colette', 'They all hatch with their eyes shut. You wait a week. It\'s been nine. I\'m being very patient about it.', 2000], ['colette', 'I tell him the colours every morning. I say red. And then I don\'t know what comes after red.', 2200], ['colette', 'You do the whole world with your nose.| So you tell him.', 1900]] },
      { t: 'play', kind: 'nose', after0: 0.2, phases: [
        { say: 'What does red do?', smells: [{ at: [0.27, 0.4], col: '#c23f30', set: 'warm', say: 'Red is a bakery door when it opens.', draw: 'door' }, { at: [0.74, 0.52], col: '#d25a2e', set: 'run', say: 'Red is running before they call you back.', draw: 'run' }] },
        { say: 'And yellow?', smells: [{ at: [0.58, 0.3], col: '#dda92f', say: 'Yellow is fries. Gone too fast.', draw: 'fries' }] },
        { stay: true, col: '#a4a5b0', say: 'He always asks about grey.', hint: 'Stop looking for it.', after: 'Grey is the warm one. He\'s under it.', draw: 'grey' }] },
      { t: 'if', flag: 'warm', then: [{ t: 'talk', side: [1, 0.13], lines: [['colette', 'I walk past that door every day. I thought it was brown.', 500]] }], else: [{ t: 'talk', side: [1, 0.13], lines: [['colette', 'I\'ve never run. I\'ve only been late.', 500]] }] },
      { t: 'talk', side: [1, 0.13], lines: [['colette', 'I told him grey was nothing. Just the colour that\'s left.', 1500], ['colette', '...', 1500], ['colette', 'Oh, you horrible little dog.', 1700], ['colette', 'And that? The blue thing?', 1700], ['miko', 'That one is them.', 1500], ['colette', 'Then he should have some.', 1700]] },
      { t: 'wool' },
      { t: 'cine', at: [408.6, 263.8], up: 6.655, from: [1.25, 0.62, 0.7], to: [0, 0.2, 0], move: { from: [1.7, 0.75, 0.9], to: [0.95, 0.4, 0.5] }, dur: 4, lines: [['p', 'Peep.', 1000]] },
      { t: 'talk', side: [1, 0.13], lines: [['colette', 'Keep the camera. We\'ve got a hundred smells to get through.', 700]] },
      { t: 'give', item: 'camera' },
      { t: 'end', ending: 'one', card: 'Grey is the warm one' }] },

  { id: 'q_pique', title: 'The Last Note', type: 'linear', npc: 'pique', start: [-101, 549], goal: 'Pique', reward: 'recorder',
    lead: 'Someone very small is humming, west along the water.',
    hook: 'Not the loud horn. The sad one, hiding underneath.', turn: 'The last note was never his. A stray cat purred it, until somebody took her home. He has left the space open ever since.',
    offer: [['pique', 'S-sorry. Am I in your way?', 0], ['pique', 'Do you hear that? No. Not the loud one. The one hiding underneath.', 1500], ['pique', 'I made that song. I can\'t go and look for it. There are so many ankles.', 1700], ['pique', 'Could I, um. Go up? On you?', 1700]],
    beats: [
      { t: 'do', fn: ({ q, setMode }) => setMode(q.npc, 'ride') },
      { t: 'cine', rel: true, from: [1.7, 0.7, 1.5], to: [0, 0.62, 0], dur: 2.8, ease: 0.8 },
      { t: 'talk', after: 'ride', lines: [['pique', 'Oh. It\'s high.', 300], ['pique', 'Stop walking and you can see it. Three, and then a gap. That\'s mine.', 1500]] },
      { t: 'play', kind: 'listen', goal: 'Stop and listen', think: 'ear', nudge: 'Stand still. The song shows on the ground', hops: [
        { at: [-128, 585], no: [{ at: [-113, 574], look: 'can', say: 'That\'s a can. It\'s doing its best.' }] },
        { at: [-147, 608], say: 'Yes! That\'s the first bit.', no: [{ at: [-134, 604], look: 'pipe', say: 'That\'s a drip. We used to play together.' }, { at: [-141, 595], look: 'clock', say: 'A clock. Very strict.' }] },
        { at: [-164, 630], say: 'It\'s going where the people are. Um. So are we.', no: [{ at: [-153, 622], look: 'can', say: 'The can again. He gets around.' }] },
        { at: [-181, 646], say: 'Close. My quills are doing the thing.', no: [{ at: [-170, 641], look: 'pipe', say: 'Another drip. Sorry. I know everybody.' }] }] },
      { t: 'talk', after: 'face', lines: [['pique', 'Here. They play it too fast, but it\'s nice.', 500], ['pique', 'Play along? When my ring gets to your paws.', 1500]] },
      { t: 'play', kind: 'ringplay', at: [-83, 97], n: 5, keep: true, goal: 'Play along', nudge: 'Press when the ring touches your paws', then: 'And here| I stop.', miss: 'A bit early. I do that too.', short: 'Longer. She had big lungs.' },
      { t: 'talk', lines: [['pique', 'Oh.', 700], ['pique', 'I don\'t play that one. It isn\'t my note.', 1800], ['pique', 'It\'s Biscuit\'s.', 1500], ['miko', 'A biscuit\'s?', 1300], ['pique', 'She\'s a cat. I did the tune, and she purred the last one. Four winters.', 1800], ['pique', 'Then a lady with a nice coat opened a basket. And Biscuit looked at me.', 2000], ['pique', 'I said, go on. It\'s warm in there. I said it like it was easy.', 2100], ['pique', '...', 1600], ['pique', 'I thought it would hurt more when it ended. It just sounds| done.', 2200], ['pique', 'There\'s a window on Rue Saint-Paul. Third floor. She got fat.', 2100], ['pique', 'I walk under it some nights. I just check it\'s warm.', 1900], ['miko', 'Is it?', 1500], ['pique', 'Yeah.| It\'s really warm.', 2100]] },
      { t: 'talk', lines: [['pique', 'Take the flute. The strap\'s worn through, sorry. And the little piano. That was for two.', 700], ['miko', 'I have a strap.', 1500]] },
      { t: 'wool' },
      { t: 'give', item: 'recorder' }, { t: 'give', item: 'synth' },
      { t: 'end', ending: 'one', card: 'It just sounds done' }] },

  // ===== the middle: nobody calls her for this one. After three friends a painter waits on the square, and the story turns round
  { id: 'q_pose', title: 'Sit Still', type: 'pearls', start: [288, -352], goal: 'The painter', who: 'The painter', reward: '',
    lead: 'A painter on Place Jacques-Cartier needs somebody who can sit.',
    story: 'One mitten each. "Your other hand must be freezing." They said, which hand?',
    hook: 'Somebody has to sit still.', turn: 'The two of them stood there this morning, one mitten each, holding hands with the other. Nobody\'s hand is cold.',
    beats: [
      { t: 'play', kind: 'pose', face: 0.4, len: 30, goal: 'Don\'t move. It itches', hold: 'You. Yes. Don\'t move.', nudge: 'Scratch while the painter looks down', fly: 'A fly. Of course there\'s a fly.', caught: ['I saw that. That\'s an extra leg now.', 'Five legs. Lovely. Sit.', 'It\'s turning into a spider.'], turn: 'There. And this is who was behind you.',
        said: [['painter', 'They stood right there this morning. One mitten each.', 300], ['painter', 'I said, the other hand must be freezing.', 1700]], hand: [['painter', 'They said, which hand?', 500], ['miko', '...', 1900]] },
      { t: 'end', ending: 'one', card: 'Which hand?' }] },

  // ===== BRANCHING (lilac): talk to start, a choice picks the ending
  { id: 'q_pistache', title: 'The Mixed-Up Show', type: 'branching', npc: 'pistache', start: [-238.3, 693.6], goal: 'Backstage', reward: 'smiphone',
    lead: 'Somebody small is in a knot. He says backstage, by the big tent.',
    hook: 'Red is for bass. And bass is for feelings.', turn: 'His people moved somewhere that takes no pigs. The phone he keeps at a hundred percent finally rings.',
    offer: [['pistache', 'Oink! Don\'t step on the red one!', 0], ['pistache', 'Red is for bass. And bass is for feelings.', 1600], ['pistache', 'The show is soon and it\'s all in a knot. Um. I\'m in a knot.', 1700], ['pistache', 'Meet me backstage? Please?', 1500]],
    beats: [
      { t: 'cine', from: [4, 3.4, 5], to: [0, 0.2, 0], move: { from: [2, 7, 9], to: [4, 3, 5] }, dur: 3 },
      { t: 'talk', lines: [['pistache', 'You came! Okay. Every plug goes home to its own colour.', 400], ['pistache', 'And they can\'t touch. They get so upset.', 1600]] },
      { t: 'play', kind: 'lines', keep: true, set: true, to: [1.29, -1.78], ang: -0.625, order: [2, 0, 3, 1], plugs: [[9.8, 5.2], [7.3, 9.6], [-8, -7.6], [-11.4, -3.9]], red: [[-2.6, -7], [-4.4, -3.2], [-5.8, -1.9], [-7.3, -2.5]], npcAt: [-3, -1.2], lift: 'Go under. I\'ll hold it up. Quick!', goal: 'Bring every cable home', nudge: 'Go around the ones that lie there',
        redLine: ['The red one! That\'s bass! I felt that!', 'Around the red one. It\'s having a hard day.'], cross: 'They touched. They hate that.', spark: 'It caught you! It\'s a fast one.', lit: ['One! Look at it!', 'They came on like they missed us.', 'Um. The last one\'s awake. It bites.'], awake: 'Run! Run it home!' },
      { t: 'talk', side: [-0.585, 0.811], marks: { dog: [1.05, 0.27], npc: [-0.57, -0.9], look: [-0.57, -0.9] }, lines: [['pistache', 'Lights! Lights! Wait. Is it buzzing? That\'s my phone. Nobody calls my phone.', 400], ['pistache', 'My trotters are shaking. Miko, you press the green thing.', 1700], ['miko', 'It says Home.', 1600], ['pistache', '...', 1700], ['pistache', 'They moved in August. There was a paper. It said no pigs. They read it to me very slowly.', 2000], ['pistache', 'So I keep it charged. A hundred percent. Every night.', 2100], ['pistache', 'You listen first.| Do they sound like they miss me?', 2000], ['p', 'We left the porch light on, folded small, like paper.', 2000], ['p', 'We say goodnight to you out loud. It\'s silly. It\'s every night.', 2200], ['p', 'There is a yard now. It has a hole in it, exactly your size.', 2300], ['pistache', '...', 1900], ['pistache', 'Again. Um. Where do we play it?', 1800]],
        choices: [{ say: 'Over the speakers. For everybody.', set: 'stage' }, { say: 'Behind the tent. Just us.', set: 'back' }] },
      { t: 'if', flag: 'stage', then: [
        { t: 'do', fn: async ({ dog, setMode, place, sleep, fade, friend }) => { fade(); await sleep(0.3); place('pistache', -224.26, 673.8, 2.4); setMode('pistache', 'wait', { tgt: [-224.26, 673.8] }); const f = friend('pistache'); if (f) f.yaw = 2.52; dog.pos.set(-223.5, 2.42, 674.25); dog.speed = 0; dog.vy = 0; dog.yaw = 2.52; dog.sitReq = true; } },
        { t: 'cine', at: [-224.0, 674.0], up: 2.4, solo: true, from: [-2.2, 0.62, 1.7], to: [1.7, 0.42, -2.4], move: { from: [-1.75, 0.5, 1.5], to: [-3.1, 1.35, 2.5] }, fov: 50, dur: 19, fx: 'phones', lines: [['pistache', 'Um. Hi. This is my phone.', 700], ['p', 'We say goodnight to you out loud.', 1900], ['p', 'Somebody in the back says it. Goodnight. And then all of them do.', 2300]] },
        { t: 'do', fn: async ({ dog, setMode, place, sleep, fade, S, snapTo }) => { fade(); await sleep(0.3); const [x, z] = snapTo(-237.2, 693.9); dog.pos.set(x, heightAt(x, z), z); dog.speed = 0; dog.sitReq = false; place('pistache', -238.9, 692.7); S.camSnap = true; } },
        { t: 'ending', ending: 'stage', card: 'Goodnight, out loud' }],
        else: [
        { t: 'talk', side: [-0.585, 0.811], lines: [['pistache', 'Again.', 700], ['p', 'It has a hole in it, exactly your size.', 1800], ['pistache', 'Again.', 1700]] },
        { t: 'wait', s: 6, line: 'Eleven percent. Four. One.' },
        { t: 'talk', side: [-0.585, 0.811], lines: [['miko', 'It\'s dead.', 600], ['pistache', 'It\'s okay. I know it by heart now. You don\'t have to charge those.', 2000]] },
        { t: 'ending', ending: 'back', card: 'By heart' }] },
      { t: 'talk', side: [-0.585, 0.811], lines: [['pistache', 'They\'re coming Sunday. With a blanket. They remembered the blanket.', 800], ['pistache', 'Can I wear a bit of that? So they know it\'s me.', 1800], ['miko', 'They\'ll know.', 1500], ['pistache', 'Um. In case.', 1500]] },
      { t: 'wool' },
      { t: 'talk', side: [-0.585, 0.811], lines: [['pistache', 'Take the phone. Somebody should be able to call you.', 600], ['pistache', 'Oh, and there\'s a crooked aerial on a roof near here. It crackles my name. I never got up there. Um. You could.', 2000]] },
      { t: 'give', item: 'smiphone' },
      { t: 'end' }] },

  { id: 'q_sol', title: 'The Night Monster', type: 'branching', npc: 'sol', start: [-82.1, -12.5], goal: 'Sol\'s wall', reward: 'lantern',
    lead: 'Something scratches in a wall, up in the old streets. Someone is not scared of it.',
    hook: 'Three weeks. Every night. Scratch, scratch.', turn: 'The monsters are an umbrella, a mop and Sol\'s own old skin. The scratching is a blind old rat, keeping his wife\'s side warm. She is only late.',
    offer: [['sol', 'Hsst. Up here. Keep low, hound.', 0], ['sol', 'Three weeks. Every night. Scratch, scratch. In the wall.', 1600], ['sol', 'I\'m not scared. I\'m a reptile. I\'m just| not going alone.', 1700]],
    beats: [
      { t: 'cine', from: [0, 1.2, 4], to: [0, 0.6, 0], dur: 2.2 },
      { t: 'night' },
      { t: 'talk', lines: [['sol', 'You came. Okay. Hold my lamp. I\'ll guard this spot. With my eyes closed.', 400], ['sol', 'They come from three sides. If they get me, tell people I was tall.', 1700]] },
      { t: 'play', kind: 'shine', at: [0, 0], creep: 0.62, goal: 'Keep the light on them', nudge: 'Turn to face them', things: [{ p: [17, 6], look: 'coat', say: 'That\'s my skin. I shed in spring. I\'ve been running from my own coat.' }, { p: [15, -13], look: 'brolly', say: 'An umbrella. It\'s an umbrella.' }, { p: [-3, 17], look: 'mop', say: 'A mop. In boots. Who does that?' }], faint: ['Sol has fainted. Again, from the start.', 'Out cold. He\'ll say he was resting.'], last: { say: 'Behind you! Oh, that one\'s enormous.', goal: 'It stays behind you', you: 'It said it back. Miko| that\'s you.' } },
      { t: 'talk', lines: [['sol', 'Ha. Three weeks. An umbrella.', 400], ['sol', '...', 1300], ['sol', 'So who\'s still scratching?', 1700], ['sol', 'And why did the lamp just go out?', 1500]] },
      { t: 'play', kind: 'dark', p: [25.54, -7.14], face: -1.2, keep: true, set: true, goal: 'Follow the warm side', think: 'warm', nudge: 'The warmth leans the right way' },
      { t: 'talk', with: [25.54, -7.14], side: [-0.93, 0.36], marks: { dog: [24.79, -8.24], npc: [24.05, -9.03], look: [25.54, -7.14] }, lines: [['p', 'Marguerite? You\'re late. I kept your side warm.', 700], ['miko', 'He can\'t see.', 1600], ['p', 'Mind the step. It\'s icy. You always forget.', 1700], ['sol', '...', 1500], ['sol', 'I\'ve been terrified of an old guy trying to take a nap.', 1800], ['sol', 'Look at that blanket. It doesn\'t reach.', 1700], ['miko', 'I have some.', 1400]] },
      { t: 'wool' },
      { t: 'talk', lines: [['sol', 'He does that every night, huh. Keeps a side warm.', 500], ['sol', 'And I\'ve been up there by myself, being scared of company.', 2000]],
        choices: [{ say: 'Leave him your lantern.', set: 'stay' }, { say: 'Go and say hello.', set: 'jokes' }] },
      { t: 'if', flag: 'stay', then: [
        { t: 'talk', with: [25.54, -7.14], side: [-0.93, 0.36], lines: [['sol', 'Sir? Here. It\'s a lamp. I know you can\'t see it. It\'s warm, is the thing.', 600], ['p', 'You\'re not Marguerite.', 1800], ['sol', 'No, sir. I\'m Sol. I\'m the noise upstairs.', 1700], ['p', 'Then sit down, noise. Not that side.', 1900]] },
        { t: 'ending', ending: 'stay', card: 'Not that side' }],
        else: [
        { t: 'talk', with: [25.54, -7.14], side: [-0.93, 0.36], lines: [['sol', 'Sol. I live in the next wall. I thought you were a monster.', 600], ['p', 'At my age that\'s a compliment.', 1700], ['sol', 'Is that side taken?', 1800], ['p', '...', 1700], ['p', 'It is.| Sit on it till she comes.', 2100]] },
        { t: 'ending', ending: 'jokes', card: 'Till she comes' }] },
      { t: 'play', kind: 'arrive', look: 'rat2', from: [20, 6], p: [25.63, -6.86], face: -1.1, sec: 5, keep: true, snd: 0, after0: 1.2 },
      { t: 'cine', p: [25.58, -7.0], solo: true, from: [-1.7, 0.6, 0.9], to: [0.1, 0.16, 0], move: { from: [-2.6, 0.95, 1.35], to: [-1.45, 0.42, 0.62] }, dur: 8, lines: [['p', 'Who are all these people?', 700], ['p', 'Marguerite. You\'re late.', 1300], ['p', 'It\'s a bakery. I work nights. I tell you every day.', 1500]] },
      { t: 'talk', lines: [['sol', 'She\'s real. I thought| you know. I thought she was.', 500], ['miko', 'Late?', 1500], ['sol', 'Yeah.| Late.', 1900], ['sol', 'Take my other lamp. I had two. I was very scared. Keep that between us.', 1900]] },
      { t: 'give', item: 'lantern' },
      { t: 'end' }] },

  { id: 'q_lin', title: 'Counting Stars', type: 'branching', npc: 'lin', start: [103.6, -445.6], goal: 'Lin\'s grass', reward: 'telescope',
    lead: 'Somebody big is sitting on the grass at Champ-de-Mars, looking up.',
    hook: 'They\'re shy. You have to hold still.', turn: 'Her sister lives across the ocean. The scarf she left has lost its smell. "Then the phone rings."',
    offer: [['lin', 'Oh, good. A dog. Dogs can sit.', 0], ['lin', 'They\'ve put up a million lightbulbs down there. Pfft. The big ones are free.', 1700], ['lin', 'Come up to my grass. Bring your bottom.', 1500]],
    beats: [
      { t: 'night' },
      { t: 'talk', lines: [['lin', 'Sit. They\'re shy. You move and they go back in.', 500]] },
      { t: 'play', kind: 'stars', n: 14, seed: 11, view: 4.6, goal: 'Hold still', goal2: 'Draw one', nudge: 'Hands off. Just wait.', nudge2: 'Pick a star. Then the next one.', shy: 'They saw you wiggle.', ask: 'Now join some up. Any shape. That one\'s yours.' },
      { t: 'talk', lines: [['lin', 'Huh. That\'s a good one. She\'d have called it a spoon.', 500], ['miko', 'Who?', 1300], ['lin', 'My sister. We had one room and one window. She counted and I listened.', 1700], ['lin', 'Then she got a job, and a kitchen with a door. Across the whole ocean.', 1900], ['lin', 'That\'s good. That\'s what you want for somebody.', 1900], ['lin', 'She left me a scarf. I smelled it every night, till it was only a scarf.', 2200], ['miko', 'Mine\'s nearly gone, too.', 1900], ['lin', 'Yeah. It gets so thin you think, that\'s it.', 2000], ['lin', '...', 1500], ['lin', 'And then the phone rings.', 2400]],
        choices: [{ say: 'Count out loud. So she hears.', set: 'finish' }, { say: 'Say nothing. Just look.', set: 'again' }] },
      { t: 'if', flag: 'finish', then: [
        { t: 'cine', here: true, solo: true, from: [4.6, 0.5, 0.9], to: [-12, 7.4, -0.6], move: { from: [4.9, 0.75, 0.9], to: [3.9, 0.4, 0.7], look: [-12, 2.2, -0.6] }, dur: 19, lines: [['lin', 'Five.', 900], ['lin', 'Six.', 1000], ['lin', '...', 1100], ['lin', 'She always skipped seven. She said it was private.', 1600], ['lin', 'Eight.', 1900]] },
        { t: 'ending', ending: 'finish', card: 'She always skipped seven' }],
        else: [
        { t: 'wait', s: 9, line: 'Nobody says anything.' },
        { t: 'cine', here: true, solo: true, from: [4.6, 0.5, 0.9], to: [-12, 5.2, -0.6], move: { from: [4.6, 0.5, 0.9], to: [3.7, 0.4, 0.7] }, dur: 5, lines: [['p', 'One falls, all the way across.', 1600]] },
        { t: 'talk', lines: [['miko', 'Did you wish?', 700], ['lin', 'No.', 1600], ['lin', 'I waved.', 2000]] },
        { t: 'ending', ending: 'again', card: 'I waved' }] },
      { t: 'talk', lines: [['miko', 'You can have some of this one.', 700], ['lin', 'That\'s a very small scarf.', 1600]] },
      { t: 'wool' },
      { t: 'talk', lines: [['lin', 'You\'ve got somebody, huh? Inside a lit window.', 700], ['miko', 'Two.', 1500], ['lin', 'Then what are you doing on my grass?', 1800], ['lin', 'Take the telescope. Look through the wrong end sometimes. It makes far away people small enough to carry.', 2100]] },
      { t: 'give', item: 'telescope' },
      { t: 'end' }] },
];

export const questById = id => QUESTS.find(q => q.id === id);
export const npcById = id => NPCS.find(n => n.id === id);
