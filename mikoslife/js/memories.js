// ============================================================================
//  The story's words and moments (2026-12-12, the owner: "The Day They Met"), kept apart from the code (js/story.js) so they are easy to
//  change. Tonight is Mark and Emily's anniversary. The note on the fridge smells of somewhere else, and Miko follows it: each of the 15
//  places is a moment of theirs. At a find, after the celebration and before the film, the two of them are there for a few seconds, faded,
//  a memory over the real street; then gone.
//
//  A memory, one per place (the key is the place's id in js/explore.js PLACES):
//    pose   how they stand, seen from where the camera is at the find:
//           'side' side by side, turned to the right of the view (they walk across it when a step has a speed)
//           'face' facing each other, side on to the view      'hug' the same, close
//           'front' side by side, turned to the camera           'away' side by side, their backs to it, looking at the place
//           'sit'  sitting on the ground side by side, turned to the camera
//    steps  what they do, in turn: [Mark's clip, Emily's clip, seconds, speed m/s (only to walk or run across)]
//           clips: walk run idle talk talk2 nod laugh point wave clap pat shrug armsX hips hair stretch lift photo dance dance2
//                  sitG grassTalk grassLaugh grassHug grassLie (sitting on the ground)
//    say    one short line, [who, words] (optional), and when it comes in (sayAt, seconds; 1 by default)
//    at     where they stand, [x, z] in the world (optional: by default a few metres in front of Miko, where the camera looks), yaw in
//           degrees the spot tool's way (optional)
//  Words: short, plain, theirs. No em dashes, no semicolons.
// ============================================================================

export const MEMORIES = {
  fiveroses: { pose: 'side', steps: [['walk', 'walk', 2.6, 1.0], ['point', 'idle', 2.4]], say: ['Mark', "One day I'll buy you that sign"], sayAt: 2.2 },
  source:    { pose: 'away', steps: [['idle', 'point', 1.8], ['laugh', 'laugh', 2.4]], say: ['Emily', "He looks like he's listening"] },
  gallery:   { pose: 'away', steps: [['armsX', 'idle', 2.2], ['shrug', 'laugh', 2.2]], say: ['Mark', "I don't get it. I love it"], sayAt: 1.6 },
  secret:    { pose: 'sit', steps: [['grassTalk', 'grassHug', 2.6], ['grassLaugh', 'grassLaugh', 2.0]], say: ['Emily', "Don't tell anyone about this spot"] },
  bonjour:   { pose: 'front', steps: [['laugh', 'wave', 2.4], ['clap', 'laugh', 2.0]], say: ['Emily', 'Bonjour!'], sayAt: 0.8 },
  gibbys:    { pose: 'face', steps: [['talk', 'hair', 2.2], ['laugh', 'laugh', 2.2]], say: ['Mark', 'I wore a tie. For you'] },
  flyjin:    { pose: 'face', steps: [['dance', 'dance2', 4.4]], say: ['Emily', "You can't dance. Keep going"], sayAt: 1.6 },
  metro:     { pose: 'side', steps: [['run', 'run', 2.0, 2.6], ['hips', 'laugh', 2.2]], say: ['Mark', 'Missed it. Want to walk?'], sayAt: 2.2 },
  armes:     { pose: 'front', steps: [['talk2', 'nod', 2.2], ['pat', 'laugh', 2.0]], say: ['Emily', 'Same time next year?'] },
  notredame: { pose: 'away', steps: [['idle', 'idle', 1.6], ['point', 'armsX', 2.6]], say: ['Emily', "It's like the sky in there"], sayAt: 1.4 },
  roue:      { pose: 'away', steps: [['point', 'idle', 2.0], ['nod', 'clap', 2.4]], say: ['Mark', 'So. Want to go up?'] },
  horloge:   { pose: 'hug', steps: [['pat', 'pat', 3.6]], say: ['Emily', 'Five more minutes'], sayAt: 1.4 },
  brewskey:  { pose: 'face', steps: [['talk', 'laugh', 2.2], ['lift', 'lift', 2.0]], say: ['Mark', 'One more round, then home'] },
  pjc:       { pose: 'side', steps: [['walk', 'walk', 2.2, 0.9], ['point', 'photo', 2.2]], say: ['Emily', "Let's get a painting of us"], sayAt: 2.0 },
  champ:     { pose: 'sit', steps: [['grassLie', 'grassTalk', 2.2], ['grassLaugh', 'grassLaugh', 2.2]], say: ['Mark', 'We should get a dog'], sayAt: 0.9 },
};

/* (2026-12-26, the owner's story brief: "a brief, tactile 2–4 second random memory flash of Mark, Emily, and Miko together at that exact spot") a second moment of
   each place; a find flashes one of the two, whichever comes. Miko is in all of them but the lawn's first one: there he only turns up as Mark says it. Both are played in
   three seconds whatever their steps add up to (story.js). dog: 'sit' in front of them (the default), 'late' */
MEMORIES.champ.dog = 'late';
export const TOGETHER = {
  fiveroses: { pose: 'front', steps: [['photo', 'wave', 2.0], ['laugh', 'laugh', 1.4]], say: ['Emily', 'Miko, look here. No, here'] },
  source:    { pose: 'front', steps: [['shrug', 'laugh', 1.8], ['point', 'laugh', 1.6]], say: ['Mark', "He's barking at art again"] },
  gallery:   { pose: 'front', steps: [['shrug', 'point', 1.8], ['laugh', 'hips', 1.6]], say: ['Emily', "No dogs, it says. He can't read"] },
  secret:    { pose: 'sit', steps: [['grassHug', 'grassTalk', 1.8], ['grassLaugh', 'grassHug', 1.6]], say: ['Mark', 'Three of us, one blanket'] },
  bonjour:   { pose: 'front', steps: [['wave', 'wave', 1.8], ['laugh', 'clap', 1.6]], say: ['Mark', 'Say bonjour, Miko'] },
  gibbys:    { pose: 'face', steps: [['talk', 'laugh', 1.8], ['laugh', 'talk', 1.6]], say: ['Emily', 'He smelled the steak from the street'] },
  flyjin:    { pose: 'face', steps: [['dance2', 'dance', 3.4]], say: ['Mark', 'Even the dog dances better'] },
  metro:     { pose: 'front', steps: [['hips', 'talk', 1.8], ['laugh', 'pat', 1.6]], say: ['Emily', 'He wants to take the stairs again'] },
  armes:     { pose: 'hug', steps: [['pat', 'pat', 3.4]], say: ['Mark', 'Come here, Miko. All of us'] },
  notredame: { pose: 'front', steps: [['idle', 'hair', 1.8], ['nod', 'laugh', 1.6]], say: ['Emily', "Look, he's quiet for once"] },
  roue:      { pose: 'front', steps: [['shrug', 'laugh', 1.8], ['laugh', 'laugh', 1.6]], say: ['Emily', 'He loved it. You screamed'] },
  horloge:   { pose: 'away', steps: [['idle', 'stretch', 1.8], ['point', 'idle', 1.6]], say: ['Mark', 'Smell that? The whole river'] },
  brewskey:  { pose: 'face', steps: [['lift', 'talk', 1.8], ['laugh', 'lift', 1.6]], say: ['Emily', 'Two pints and a bowl of water'] },
  pjc:       { pose: 'front', steps: [['armsX', 'hair', 1.8], ['laugh', 'laugh', 1.6]], say: ['Mark', "Sit still, Miko. He's painting you"] },
  champ:     { pose: 'sit', steps: [['grassTalk', 'grassLaugh', 1.8], ['grassLaugh', 'grassHug', 1.6]], say: ['Emily', 'This is where we picked your name'] },
};

/* the ending, at home: the door opens, they come in tired, sit on the couch and tell each other how they met; Miko climbs up between them.
   door: what's said at the door; couch: the lines in turn (who, words); climb: after which couch line Miko climbs up; credits: the soft
   cards at the end, one after another (big line, small line) */
export const ENDING = {
  door: ['Emily', 'Hi, you. Did you wait up?'],
  door2: ['Mark', "Hey monkey, we're home"],
  couch: [
    ['Emily', 'Where did we meet again?'],
    ['Mark', 'The BONJOUR sign. You said it first'],
    ['Emily', 'I was talking to the sign'],
    ['Mark', 'Then the wheel. You said yes before the top'],
    ['Emily', "Champ-de-Mars. You said, let's get a dog"],
    ['Mark', 'Best idea I ever had'],
    ['Emily', 'Happy anniversary, you two'],
  ],
  climb: 5,
  credits: [["Miko's Life", ''], ['Happy anniversary', 'Mark and Emily'], ['Thank you for walking with Miko', '']],
};

/* the chapters, each with one goal (the pause menu's Story page, and a small card as each one starts) */
export const CHAPTERS = [
  { n: 1, name: 'The note', goal: 'Find your glasses and radio, then go out' },
  { n: 2, name: 'The first places', goal: 'Follow the scent to 5 places' },
  { n: 3, name: 'The city by night', goal: 'Find all 15 places' },
  { n: 4, name: 'Home before them', goal: 'Get home before Mark and Emily' },
];
