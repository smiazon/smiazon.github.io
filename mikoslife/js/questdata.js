// ============================================================================
//  Quests (2026-12-13, the owner: animal friends, quests, gifts; six of them since 2026-12-25). Data only: the quest engine (quests.js) runs it, the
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
    story: 'Sol was scared of the thing in the wall for three weeks. It was an old blind rat, keeping his wife\'s side of the blanket warm.' },
  { id: 'colette', name: 'Colette', species: 'pigeon', colour: 0x9aa0b0, size: 0.3,
    gait: { walk: 0.9, run: 2.0, style: 'head-bob strut, short hops ahead' },
    call: { kind: 'flyby', from: 'above', steps: 'wing claps', lines: ['Cooh! You. The long dog.', 'I need a colour. It\'s urgent.'] },
    home: [475.2, 708.3], bonds: [{ id: 'lin', how: 'reads her the weather' }],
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
    home: [-36, 488], bonds: [{ id: 'sol', how: 'hums under his wall' }],
    personality: 'Shy, polite to lampposts. Plays every song but one to the end.',
    story: 'Pique left the last note of the song empty for the cat who used to purr it. He kept the space for four winters.' },
  { id: 'remi', name: 'Rémi', species: 'raccoon kit', colour: 0x8a8a90, size: 0.35,
    gait: { walk: 1.4, run: 4.4, style: 'scampering, hands always busy' },
    call: { kind: 'tug', from: 'behind', steps: 'small claws on cardboard', lines: ['Whoa, whoa. Watch the paws, kid.', 'You\'re standing on a business.'] },
    home: [-425.9, 321.4], bonds: [{ id: 'pistache', how: 'shares his crusts with him' }],
    personality: 'Fast talker, soft middle. Runs a delivery route for one customer.',
    story: 'Rémi\'s mum had the pie shop. She died last winter. Every Friday he still carries one box to her bench, and says what she never got to hear.' },
];

// ---------------------------------------------------------------- the six quests
/* (2026-12-25, the owner's story brief: six core friends, "deeper in lore and more emotionally gutting", in an Animal Crossing sort of talk: casual, funny,
   a bit defensive, painfully honest. The person in the scene ('p') speaks the way this town's people do: a line of poetry. Bobo, Tico, Nonna and Augustin and their
   gifts, the ball, the frisbee and the kite, left the game's quests: those toys live in the flat now) */
export const QUESTS = [
  // ===== LINEAR (amber): starts by itself when you walk near
  { id: 'q_remi', title: 'Pie Night', type: 'linear', auto: true, npc: 'remi', start: [-394.7, 339.4], goal: 'Rémi\'s corner', reward: 'skateboard',
    hook: 'It\'s a delivery route. Fridays only. Very serious.', turn: 'The bakery is closed for good. The customer is his mum, who died last winter. He always told her "in a minute".',
    beats: [
      { t: 'cine', from: [0, 1.2, 4], to: [0, 0.4, 0], dur: 2.4 },
      { t: 'talk', lines: [['remi', 'Whoa, whoa. Watch the paws, kid. That\'s a business you\'re standing on.', 0], ['miko', 'It\'s a cardboard box.', 1500], ['remi', 'It\'s a delivery route. Fridays only. Very serious.', 1400], ['remi', 'My mum\'s place does the pies. Burnt sugar on top. On purpose.', 1700], ['remi', 'And I lost the smell at the corner. You\'ve got the nose. Go on, go.', 1700]] },
      { t: 'play', kind: 'scent', to: [424.2, 106.4], goal: 'Follow the burnt sugar' },
      { t: 'talk', lines: [['miko', 'The sign\'s off.', 500], ['remi', 'What? Yeah. No. It\'s a mood thing. Lighting.', 1500], ['p', 'Come in from the dark, little ones. The oven kept a small sunrise for you.', 1800], ['remi', 'She talks like that. Boxes are round the back. Hurry up, they go cold.', 1700]] },
      { t: 'play', kind: 'carry', items: [[414, 113], [435, 101], [426, 120]], to: [424.2, 106.4], target: 'crate', look: 'box', goal: 'Load the warm boxes', itemLabel: 'A warm box', toLabel: 'The cart' },
      { t: 'talk', lines: [['remi', 'Okay. Don\'t stop for anybody. If a gull asks, we\'re a bank.', 500], ['remi', 'We\'re going to the water. The bench under the lamp.', 1600]] },
      { t: 'goto', x: 300, z: 420, r: 5, mode: 'lead', label: 'The bench by the water' },
      { t: 'talk', lines: [['remi', 'Here\'s good. Put it down.', 500], ['remi', 'No. There. Next to me. Leave a gap.', 1500], ['miko', 'Who\'s it for?', 1300], ['remi', 'Nobody\'s coming.', 1600], ['remi', '...', 1700], ['remi', 'The sign\'s been off since February, kid.', 1700], ['remi', 'She got tired. Then she got really tired.', 1800], ['remi', 'She sat there. Right there. Shoes off. Every Friday.', 1800], ['remi', 'She\'d say, eat, it\'s getting cold. And I\'d say, in a minute.', 2000], ['remi', '...', 1700], ['remi', 'I always said in a minute.', 2000], ['miko', 'Can I sit?', 1500], ['remi', 'Not there.| Here. Other side.', 1700]] },
      { t: 'wait', s: 7, line: 'The box is warm. The bench is not.' },
      { t: 'talk', lines: [['remi', 'That lady doesn\'t even bake on Fridays. She just lights the oven for me.', 600], ['remi', 'So the street smells right for one hour.', 1700], ['remi', 'Okay. You can eat. It\'s getting cold.', 1900], ['miko', 'In a minute.', 1900], ['remi', '...', 1800], ['remi', 'Ha.', 1500], ['remi', 'Yeah.| In a minute.', 2100]] },
      { t: 'talk', lines: [['remi', 'Here. Take my wheels. I walk home from here anyway.', 900], ['remi', 'Just go fast past this corner, okay? So I don\'t have to hear it quiet.', 1800]] },
      { t: 'give', item: 'skateboard' },
      { t: 'end', ending: 'one', card: 'In a minute' }] },

  // ===== STRING OF PEARLS (sea glass): talk to start, one thread with beads along it
  { id: 'q_colette', title: 'First Morning', type: 'pearls', npc: 'colette', start: [475.2, 598.3], goal: 'Colette\'s nest', reward: 'camera',
    hook: 'Three colours. Loud ones. Not pigeon grey.', turn: 'Her youngest was born blind. She does not need photos, she needs somebody who knows the world by nose.',
    offer: [['colette', 'Cooh! You. The long dog. Are you busy? No. Good.', 0], ['colette', 'I need three colours. By this morning. It\'s urgent.', 1600], ['colette', 'Loud ones. Not wet brick, darling. I have wet brick at home.', 1700], ['colette', 'My nest. Don\'t be slow about it.', 1400]],
    beats: [
      { t: 'cine', from: [2.5, 1.4, 2.5], to: [0, 0.3, 0], dur: 2.6 },
      { t: 'talk', lines: [['colette', 'Here. My camera. Yes, mine. I found it, so it\'s mine.', 400], ['colette', 'Bring me something that screams.', 1500], ['miko', 'What\'s it for?', 1200], ['colette', 'It\'s for| somebody. Go. Coo. Go.', 1500]] },
      { t: 'play', kind: 'photo', things: [{ look: 'flower', p: [-213, -538], name: 'something pink', after: 'Yes! That one sings. Next.' }, { look: 'balloon', p: [-175, -278], name: 'something red', after: 'Look at it. No shame at all. Next.' }, { look: 'cat', p: [11, -24], name: 'something orange', after: 'Orange. With teeth. Hm. Good. Back up slowly.' }], goal: 'Take a photo of' },
      { t: 'talk', lines: [['colette', 'Three. You got three.', 400], ['colette', 'He\'s not at the nest. I took him up on the roof this morning.', 1700], ['colette', 'There\'s wind up there. He likes wind. Come on.', 1700]] },
      { t: 'play', kind: 'scene', look: 'nest', x: 408.6, z: 263.8, up: 6.655, face: -1.7, keep: true, set: true },/* (2026-12-26, the owner's brief: "then reunite at the Grand Quai roof park") */
      { t: 'goto', x: 408.6, z: 263.8, up: 6.655, r: 3, mode: 'free', label: 'Up to the roof park' },
      { t: 'talk', lines: [['colette', 'Put them down. One, two, three. In front of him.', 500], ['colette', 'Look, little one. Look what the dog brought.', 1600], ['p', 'Peep.', 1300], ['miko', 'He\'s facing the wrong way.', 1500], ['colette', '...', 1700], ['colette', 'No.| He isn\'t.', 1900], ['colette', 'He hatched with his eyes shut. They all do. You wait a week.', 1900], ['colette', 'It\'s been nine. I\'m being very patient about it.', 2000], ['colette', 'I tell him the colours every morning. I say red. And then I don\'t know what comes after red.', 2300], ['colette', 'You do the whole world with your nose. So you tell him.| What does red do?', 2000]],
        choices: [{ say: 'Red is a bakery door when it opens.', set: 'warm' }, { say: 'Red is running before they call you back.', set: 'run' }] },
      { t: 'talk', lines: [['p', 'Peep?', 700], ['miko', 'Yellow is fries. Warm, salty, gone too fast.', 1700], ['p', 'Peep! Peep peep.', 1300], ['colette', 'He\'s leaning. Look at him lean. He never leans.', 1700], ['colette', 'Yellow is fries. My whole life a pigeon, and nobody said.', 1900], ['colette', '...', 1500], ['colette', 'He always asks about grey.', 1800], ['colette', 'I tell him it\'s nothing. I say it\'s just the colour that\'s left.', 2100], ['miko', 'Grey is the warm one.', 1900], ['miko', 'It\'s the one he\'s sitting under.', 2000], ['colette', '...', 2000], ['colette', 'Oh, you horrible little dog.', 1900], ['colette', 'Come here.', 1700]] },
      { t: 'cine', at: [408.6, 263.8], up: 6.655, from: [-1.25, 0.62, 1.0], to: [0, 0.2, 0], move: { from: [-1.7, 0.8, 1.3], to: [-0.95, 0.42, 0.75] }, dur: 5, lines: [['p', 'Peep.', 1400]] },
      { t: 'talk', lines: [['colette', 'Keep the camera. We don\'t need pictures. We\'ve got a hundred smells to get through.', 900]] },
      { t: 'give', item: 'camera' },
      { t: 'end', ending: 'one', card: 'Grey is the warm one' }] },

  { id: 'q_pique', title: 'The Last Note', type: 'linear', npc: 'pique', start: [-37, 489], goal: 'Pique\'s bush', reward: 'recorder',
    hook: 'Not the loud horn. The sad one, hiding underneath.', turn: 'The last note was never his. A stray cat purred it, until somebody took her home. He has left the space open ever since.',
    offer: [['pique', 'S-sorry. Am I in your way?', 0], ['pique', 'Do you hear that horn? No. Not the loud one.', 1600], ['pique', 'The sad one. Hiding underneath.', 1500], ['pique', 'I know that song. I made that song. Could you, um. Meet me at my bush?', 1800]],
    beats: [
      { t: 'cine', from: [2, 1, 2], to: [0, 0.2, 0], dur: 2.6 },
      { t: 'talk', lines: [['pique', 'You came. Sorry. Thank you. Sorry.', 400], ['pique', 'I used to play it outside the Métropolitain. With Biscuit.', 1700], ['miko', 'With a biscuit?', 1300], ['pique', 'Biscuit\'s a cat.', 1300], ['pique', 'I can\'t go up there by myself. There are so many ankles. Would you follow it with me?', 2000]] },
      { t: 'play', kind: 'scent', to: [-189, 183], goal: 'Follow the music' },
      { t: 'talk', lines: [['pique', 'Here. This bit. They play it too fast, but it\'s nice.', 500], ['pique', 'Play along? Very small. Nobody looks down here.', 1700]] },
      { t: 'play', kind: 'beat', n: 5, tempo: 1.1, look: 'note', goal: 'Play along with Pique', word: 'Play' },
      { t: 'talk', lines: [['pique', 'That\'s all of it. Except the end.', 500], ['miko', 'What\'s the end?', 1400], ['pique', 'I don\'t play the end. It isn\'t my note.', 1800], ['pique', 'I did the tune, and Biscuit purred the last one. Every night. Four winters.', 2100], ['pique', 'Then a lady with a nice coat opened a basket. And Biscuit looked at me.', 2100], ['pique', 'I said, go on. It\'s warm in there.', 1900], ['pique', 'I said it like it was easy.', 2000], ['pique', '...', 1700], ['pique', 'So I play every bar, and then I stop, and I leave the space.| In case.', 2300], ['pique', 'You do it. Please. Just the one note. I\'ll hold my breath.', 1900]] },
      { t: 'play', kind: 'bark', npcAt: [-189, 183], goal: 'The last note', word: 'Sing' },
      { t: 'wait', s: 5, line: 'It goes out over the whole square. Nothing stops it.' },
      { t: 'talk', lines: [['pique', 'Oh.', 700], ['pique', 'You got it right on the first try.', 1800], ['pique', 'I thought it would hurt more when it finally ended.', 2000], ['pique', 'Turns out it just sounds| done.', 2200], ['pique', '...', 1600], ['pique', 'There\'s a window on Rue Saint-Paul. Third floor. There\'s a cat in it now. She got fat.', 2200], ['pique', 'I walk under it some nights. I don\'t play anything. I just check it\'s warm.', 2100], ['miko', 'Is it?', 1600], ['pique', 'Yeah.| It\'s really warm.', 2200]] },
      { t: 'talk', lines: [['pique', 'Here. The flute was mine. The little piano was for two.', 900]] },
      { t: 'give', item: 'recorder' }, { t: 'give', item: 'synth' },
      { t: 'end', ending: 'one', card: 'It just sounds done' }] },

  // ===== BRANCHING (lilac): talk to start, a choice picks the ending
  { id: 'q_pistache', title: 'The Mixed-Up Show', type: 'branching', npc: 'pistache', start: [-238.3, 693.6], goal: 'Backstage', reward: 'smiphone',
    hook: 'Red is for bass. And bass is for feelings.', turn: 'His people moved somewhere that takes no pigs. The phone he keeps at a hundred percent finally rings.',
    offer: [['pistache', 'Oink! Don\'t step on the red one!', 0], ['pistache', 'Red is for bass. And bass is for feelings.', 1600], ['pistache', 'The show is soon and it\'s all in a knot. Um. I\'m in a knot.', 1700], ['pistache', 'Meet me backstage? Please? Walk around the red one.', 1500]],
    beats: [
      { t: 'cine', from: [3, 1.4, 3], to: [0, 0.4, 0], dur: 2.6 },
      { t: 'talk', lines: [['pistache', 'You came! Okay. Every plug goes home to its own colour.', 400], ['pistache', 'Everything should get to go home to its own colour.', 1700], ['pistache', 'Um. Never mind. Carry!', 1500]] },
      { t: 'play', kind: 'cables', n: 4, to: [-1.74, 2.44], ang: 2.52, plugs: [[15, 7], [-13, 13], [-15, -11], [11, -15]], goal: 'Plug each cable into its colour' },
      { t: 'talk', lines: [['pistache', 'Lights! Did you see that? They came on like they missed us.', 400], ['pistache', 'Sound check. One, two. Tap with me.', 1500]] },
      { t: 'play', kind: 'beat', n: 4, tempo: 0.95, goal: 'Sound check', word: 'Tap' },
      { t: 'talk', lines: [['p', 'Five minutes, my stars. The night is holding the door for you.', 400], ['pistache', 'Wait. Is it buzzing? That\'s my phone. Nobody calls my phone.', 1800], ['pistache', 'My trotters are shaking. Miko, you press the green thing.', 1700], ['miko', 'It says Home.', 1600], ['pistache', '...', 1800], ['pistache', 'They moved in August. To a place with an elevator.', 1900], ['pistache', 'There was a paper. It said no pigs. They read it to me very slowly.', 2100], ['pistache', 'They said they\'d call when they found a yard. So I keep it charged. A hundred percent. Every night.', 2300], ['pistache', 'You listen first. Just tell me.| Do they sound like they miss me?', 2100], ['p', 'We left the porch light on, folded small, like paper.', 2000], ['p', 'We say goodnight to you out loud. It\'s silly. It\'s every night.', 2300], ['p', 'There is a yard now. It has a hole in it, exactly your size.', 2400], ['pistache', '...', 2000], ['pistache', 'Play it again. Um. Where do we play it?', 1800]],
        choices: [{ say: 'Over the speakers. For everybody.', set: 'stage' }, { say: 'Behind the tent. Just us.', set: 'back' }] },
      { t: 'if', flag: 'stage', then: [
        { t: 'cine', p: [13.3, -18.8], from: [7, 3, -9.8], to: [-1.7, 2.6, 2.4], dur: 9, lines: [['pistache', 'Um. Hi. This is my phone.', 600], ['p', 'We say goodnight to you out loud.', 2000], ['p', 'The whole crowd goes quiet.', 2200], ['p', 'Then somebody in the back says it. Goodnight. And then all of them do.', 2200]] },
        { t: 'ending', ending: 'stage', card: 'Goodnight, out loud' }],
        else: [
        { t: 'talk', lines: [['pistache', 'Again.', 700], ['p', 'It has a hole in it, exactly your size.', 1900], ['pistache', 'Again.', 1800]] },
        { t: 'wait', s: 8, line: 'Eleven percent. Four. One.' },
        { t: 'talk', lines: [['miko', 'It\'s dead.', 700], ['pistache', 'It\'s okay. I know it by heart now.', 1900], ['pistache', 'That\'s where you put the ones you don\'t have to charge.', 2200]] },
        { t: 'ending', ending: 'back', card: 'By heart' }] },
      { t: 'talk', lines: [['pistache', 'They\'re coming Sunday. With a blanket. They remembered the blanket.', 900], ['pistache', 'Take the phone. Somebody should be able to call you.', 1900], ['pistache', 'Oh, and there\'s a crooked aerial on a roof near here. It crackles my name. I never got up there. Um. You could.', 2300]] },
      { t: 'give', item: 'smiphone' },
      { t: 'end' }] },

  { id: 'q_sol', title: 'The Night Monster', type: 'branching', npc: 'sol', start: [-82.1, -12.5], goal: 'Sol\'s wall', reward: 'lantern',
    hook: 'Three weeks. Every night. Scratch, scratch.', turn: 'It is an old blind rat pulling up his blanket, keeping his wife\'s side warm. And the skin on the stones is Sol\'s own.',
    offer: [['sol', 'Hsst. Up here. Keep low, hound.', 0], ['sol', 'Three weeks. Every night. Scratch, scratch. In the wall.', 1700], ['sol', 'Big thing. Claws. It leaves skin.', 1600], ['sol', 'I\'m not scared. I\'m a reptile. I\'m just| not going alone.', 1800]],
    beats: [
      { t: 'cine', from: [0, 1.2, 4], to: [0, 0.6, 0], dur: 2.6 },
      { t: 'talk', lines: [['sol', 'You came. Okay. Quiet feet.', 400], ['sol', 'It drops bits of itself. Find the bits. I\'ll guard this spot. With my eyes closed.', 1900]] },
      { t: 'find', items: [{ p: [16, 9], r: 2.4, what: 'A long dry skin', snd: 'rustle' }, { p: [26, -7], r: 2.4, what: 'Crumbs, in a neat row', snd: 'crunch' }, { p: [11, -20], r: 2.4, what: 'A thread of blue wool', snd: 'rustle' }] },
      { t: 'talk', lines: [['sol', 'Skin. Crumbs. Wool.', 400], ['sol', 'What kind of monster knits?', 1500], ['sol', 'There. Behind that stone. Listen. You look. You\'ve got the longer neck.', 1800]] },
      { t: 'play', kind: 'reveal', p: [-5, 4], look: 'rat', goal: 'Look behind the stone', label: 'The scratching', word: 'Look', after: 'Somebody old, pulling up a blanket' },
      { t: 'talk', lines: [['miko', 'It\'s a blanket.', 400], ['sol', 'It\'s a what?', 1300], ['p', 'Marguerite? Is that you? You\'re late. I kept your side warm.', 1900], ['sol', '...', 1700], ['sol', 'Who\'s Marguerite?', 1500], ['p', 'Mind the step. It\'s icy. You always forget.', 1900], ['miko', 'He can\'t see. There\'s nobody else in there.', 1900], ['sol', 'Oh, man.', 1700], ['sol', 'I\'ve been terrified of an old guy trying to take a nap.', 1900], ['sol', 'And that\'s my skin. I shed in spring. I\'ve been running from my own coat.', 2100], ['sol', '...', 1700], ['sol', 'He does that every night, huh. Keeps a side warm.', 2000], ['sol', 'And I\'ve been up here by myself, being scared of company.', 2200]],
        choices: [{ say: 'Leave him your lantern.', set: 'stay' }, { say: 'Come down and say hello.', set: 'jokes' }] },
      { t: 'if', flag: 'stay', then: [
        { t: 'talk', lines: [['sol', 'It\'s my light, though.', 500], ['sol', 'Yeah. Okay. Give it here.', 1600], ['sol', 'Sir? Here. It\'s a lamp. I know you can\'t see it. It\'s warm, is the thing.', 2000], ['p', 'Oh.| You\'re not Marguerite.', 2100], ['sol', 'No, sir. I\'m Sol. I\'m the noise upstairs.', 1900], ['p', 'Then sit down, noise. Not that side.', 2000]] },
        { t: 'ending', ending: 'stay', card: 'Not that side' }],
        else: [
        { t: 'talk', lines: [['sol', 'What do I even say?', 500], ['miko', 'Say your name.', 1500], ['sol', 'Sol. I live in the next wall. I thought you were a monster.', 1900], ['p', 'At my age that\'s a compliment.', 1800], ['sol', 'Ha.', 1400], ['sol', 'Is that side taken?', 1900], ['p', '...', 1900], ['p', 'It has been.| Not tonight.', 2300]] },
        { t: 'wait', s: 6, line: 'Two old men. One blanket.' },
        { t: 'ending', ending: 'jokes', card: 'Not tonight' }] },
      { t: 'talk', lines: [['sol', 'Turns out I own two lanterns. I was using both. I was very scared.', 900], ['sol', 'Take one. And keep it between us, yeah?', 1700]] },
      { t: 'give', item: 'lantern' },
      { t: 'end' }] },

  { id: 'q_lin', title: 'Counting Stars', type: 'branching', npc: 'lin', start: [103.6, -445.6], goal: 'Lin\'s grass', reward: 'telescope',
    hook: 'A million lightbulbs, just to forget the big ones are free.', turn: 'Her sister lives across the ocean. The night sky is the only ceiling they still share.',
    offer: [['lin', 'Oh, good. A dog. Dogs can sit.', 0], ['lin', 'They\'ve put up a million lightbulbs down there. Pfft.', 1700], ['lin', 'Just to forget the big ones are already free.', 1700], ['lin', 'Come up to my grass when it\'s dark. Bring your bottom.', 1500]],
    beats: [
      { t: 'cine', from: [4, 2, 4], to: [0, 0.8, 0], dur: 2.8 },
      { t: 'talk', lines: [['lin', 'Still too bright. Puff those out for me? I\'d get up, but.| Well. Look at me.', 1700]] },
      { t: 'play', kind: 'visit', npcAt: [0, 0], look: 'lantern', spots: [[19, 11], [-19, 14], [15, -19], [-17, -17]], goal: 'Blow out the lanterns', word: 'Blow', spotLabel: 'A lantern' },
      { t: 'goto', p: [0, 0], r: 3, mode: 'free', label: 'Sit with Lin' },
      { t: 'talk', lines: [['lin', 'There.| There they are.', 500], ['lin', 'Count with me. When one blinks, that\'s one.', 1600]] },
      { t: 'play', kind: 'beat', n: 5, tempo: 1.3, look: 'star', goal: 'Count the stars', word: 'Count' },
      { t: 'talk', lines: [['lin', 'See that little blue one? My sister has that one too. I checked.', 500], ['miko', 'Where is she?', 1500], ['lin', 'Across the whole ocean. When I\'m sad it\'s already tomorrow there.', 2100], ['lin', 'We had one room and one window. She had the bed by it. She counted, and I listened.', 2300], ['lin', 'Then she got a job, and a person, and a kitchen with a door.', 2000], ['lin', 'That\'s good. That\'s what you want for somebody.', 2000], ['lin', '...', 1800], ['lin', 'Nobody tells you it\'s the last night under the same ceiling.', 2100], ['lin', 'You just sleep through it.', 2200], ['lin', 'So I come up here. This is the only one we\'ve got left.', 2200], ['miko', 'What if she isn\'t looking?', 1900], ['lin', 'Then I\'ll keep her place.', 2300]],
        choices: [{ say: 'Count out loud. So she hears.', set: 'finish' }, { say: 'Say nothing. Just look.', set: 'again' }] },
      { t: 'if', flag: 'finish', then: [
        { t: 'cine', from: [-3, 1.2, -3], to: [6, 30, 10], dur: 12, lines: [['lin', 'Five.', 1200], ['lin', 'Six.', 1200], ['lin', '...', 1300], ['lin', 'She always skipped seven. She said it was private.', 1800], ['lin', 'Eight.', 2200]] },
        { t: 'ending', ending: 'finish', card: 'She always skipped seven' }],
        else: [
        { t: 'wait', s: 14, line: 'Nobody says anything.' },
        { t: 'cine', from: [-3, 1.2, -3], to: [6, 30, 10], dur: 6, lines: [['p', 'One falls, all the way across.', 2600]] },
        { t: 'talk', lines: [['miko', 'Did you wish?', 800], ['lin', 'No.', 1700], ['lin', 'I waved.', 2100]] },
        { t: 'ending', ending: 'again', card: 'I waved' }] },
      { t: 'talk', lines: [['lin', 'You\'ve got somebody, huh? Inside a lit window.', 900], ['miko', 'Two.', 1500], ['lin', 'Then what are you doing on my grass?', 1900], ['lin', 'Take the telescope. Look through the wrong end sometimes. It makes far away people small enough to carry.', 2300]] },
      { t: 'give', item: 'telescope' },
      { t: 'end' }] },
];

export const questById = id => QUESTS.find(q => q.id === id);
export const npcById = id => NPCS.find(n => n.id === id);
