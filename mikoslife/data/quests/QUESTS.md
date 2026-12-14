# Quests: ten animal friends (2026-12-14, round 3: the owner's revised stories)

Data: `js/questdata.js` (NPCS, QUESTS, ITEMS, TYPE_COL). Engine: `js/quests.js`. The small activities: `js/questplay.js`. The friends in 3D: `js/questnpc.js`.

The owner's brief for round 2: the old lines "dont make any sense". Make each story personal to its animal, not about the map. A hook in the first seconds, a simple want, things to do with your paws, one clever turn, a warm ending. Obvious what to do. GTA-style giving: talk, the start goes on the mini map and the map, click it on the map to see the way. Animals bigger, their steps soft.

Colour by type: linear amber `#ffb547` (quick, starts by itself), string of pearls sea glass `#7fd6c2` (one thread, beads along it), branching lilac `#c48cff` (a choice picks the ending).

Round 3 (2026-12-14): the owner approved ten revised stories (below) and asked for slower, simpler, more human dialogue: "make the dialogue slower ... really make the dialogue simpler and easier to understand, more human. have more unique pauses. like ugh..". And the things to do further apart.
- Talk timing (quests.js `say`): types at 24 letters a second, a little stop on each `.` and `,`, each line stays up `max(2.2 s, 1.2 s + 0.06 s a letter)`, the typing dots before a line are its delay x1.25, and a real beat (0.35 s) between lines with no delay. A `|` inside a line is a held breath: the typing stops 0.8 s, the `|` never shows. Cine subtitles stay `max(2.4 s, 0.8 s + 0.08 s a letter)`.
- Each friend has its own fillers: Bobo "Okay okay okay", "Ha", Tico "um", "uh", "Oh no no", Nonna "Hoo", "Ahh..", "Hmph", Rémi "Wait. Wait wait. Sniff.", Colette "Coo", "Hm", Augustin long held breaths and "Hmm", Pique "hm", "Hm hm hmm", Pistache "Um", "Oh no oh no", Sol "Hhh", "Ugh..", Lin "Mm", "Well". A line that is only "..." is a held beat.
- Spots spread out: collectibles, lanterns, photo subjects and plugs now 17 to 27 m from the start (were 6 to 9), Rémi's smell trail runs about 490 m to the bakery, Pique's dog is about 390 m away on foot. Every spot was checked in the game: on open walkable ground after `snap` (questplay.js, now a 12 m search), and the town route finds a way to it from the start.

Rules kept: no combat, no magic beyond animals talking, short plain lines a 10-year-old follows, no em dashes, no semicolons, no emoji, no street names in any line ("..." and "ugh.." are fine, the owner asked).

## How a quest is found
- **Linear** (Bobo, Tico, Nonna, Rémi): walk near the friend and it starts by itself. The friend calls first, its box at the edge of the screen on its side.
- **Pearls and branching**: the friend calls, X to talk. It says its want and where to meet (`offer`). "On your map": the meeting spot goes on the mini map (diamond in the quest's colour with a paper label) and the big map, and becomes the objective with its route. Walk there and the quest begins. The friend goes there by itself (unseen when far).
- On the big map (M), click a quest's diamond: its card (title, friend, the hook, where) and the player's pin on that spot with the walking route drawn at once.
- Not met yet: hidden (dev mode shows every start, faint).
- During a quest the tracker (top left) shows the title, one line of goal and a count, and the next thing is the objective on the mini map with its label.

## The activities (js/questplay.js)
Each is forgiving (a miss is "Almost", nothing fails) and takes a minute or two.
| kind | what you do | used by |
|---|---|---|
| carry | walk into a thing to pick it up (it rides in Miko's mouth), walk it to the glowing ring | Bobo balloons, Nonna goal posts, Rémi carries the baker's pies, Augustin kite bits |
| cables | plugs of four colours (blue, yellow, white, black: colours a dog tells apart) lie around, a row of sockets: each plug to its own colour. A cable runs from the spool to every plug | Pistache backstage |
| beat | a ring closes on a dot: X as it lands (Space works too) | Bobo party song, Tico stands his ground before the crow, Pique's song, Pistache sound check, Lin counting stars |
| swing | an arrow swings over a bar: X while it is in the light | Tico stacking crates, Nonna penalties (a narrower light, a miss is "Saved"), Augustin lifting the kite |
| scent | warm puffs along the way: walk through them | Rémi follows his mum's pie to the bakery |
| seek | a friend hides in a bush, the one that rustles: walk up to it, it runs to another | (none now) |
| photo | a frame in the middle of the screen: the thing in it, close: X (or the polaroid's own G) | Colette's three pictures |
| visit | go to each and X | Lin's lanterns |
| bark | bark (Z) | Pique: show him the sound, then again |
| callback | far across town one of the town's own dogs (fauna.js) sits at a spot, marked on the mini map and the map with its route, a Z Bark cap over it within 18 m. Bark within 14 m: it looks up, barks back (the bark sound, lower: `sfx('bark', x, z, {pitch: 0.74})`, a WOOF bubble), turns and trots off down the street. Out of sight (over 26 m and off screen, or over 70 m) it is let go back to the town's pool. Fauna.js skips its own walk for a held dog (`d.held`) | Pique's last note |
| reveal | a thing that sways and scratches (a rustle every 2 to 3.6 s): walk up to it and X | Sol's monster, a branch |
| tow | the friend runs for once, pulled by its kite: keep up | Augustin |
Older steps still in use: talk, goto, sneak (Tico, now "back a bit, try again" instead of a fail), find (a glint on the spot, and the nearest one left is the objective on the mini map: Pique's sounds, Sol's scratch marks).

## The ten stories (2026-12-14, the owner's revised stories)
| # | Title | Type | Friend | The story | Activities | Ending | Reward |
|---|---|---|---|---|---|---|---|
| 1 | Welcome Party | linear | Bobo, monkey | Bobo has thrown a party for every new animal in town but never had one himself, so he throws Miko the welcome he always wished someone had thrown for him. | carry 3 balloons to the pole, tap the party song (6 beats), stand by the pole, eyes shut | "Did anyone throw you one?" "No. Nobody did. So I throw the one I wanted." Miko: "Hey, Bobo. We're glad you're here." Card "Glad you're here" | Mini synth |
| 2 | Tail Tale | linear | Tico, gecko | Tico's tail grows back every time he loses it, so all his life he has dropped it on purpose to run from anything scary. A crow steals it, and for the first time he stays and fights for something. | sneak past the sleeping man with the torch, stack 3 crates (timing), climb to the nest, stand your ground before the crow (5 beats, "Stay") | "I didn't run. I always run. Not today." Card "He stayed" | Frisbee (in the crow's nest, id `frisbee`, was the laser pointer) |
| 3 | Too Small to Play | linear | Nonna, otter | The best goalkeeper on the river. Her grandkits moved away and stopped calling, so she challenges everyone to a penalty shootout just to have someone to play with. Miko finally beats her, she laughs for the first time in years and asks her to come back tomorrow. | carry 2 posts to make the goal, score 3 penalties (a narrow light, misses are "Saved") | "Come back tomorrow? Same time?" "Same time." Card "Same time tomorrow" | Soccer ball ("Now you have to come back") |
| 4 | Pie Night | linear | Rémi, raccoon kit | Rémi follows a smell he swears is his mum's pie. At the bakery he learns his mum used to work there and is gone. The baker makes her recipe every night so it still smells like home. | follow the smell about 490 m to L'Amour du Pain on Place d'Youville (a real bakery, data/biz_osm.json, world 29.5, 445.8), carry 3 hot pies to the window for the baker | "You're Mireille's boy." "She's gone. Last winter." "I make her pie every night. So you can always find home." Card "Smells like home" | Skateboard (the baker found it by the bins) |
| 5 | First Morning | pearls | Colette, pigeon | Colette is afraid her chick will be born into a world as grey as her pigeon life, so Miko photographs every pretty thing in town. The chick ignores the photos and stares at Colette: she was the pretty thing all along. | she lends the camera when the photos begin ("Borrow my camera"), photos of a flower, a red balloon, a sleepy cat, back to the nest | "She's looking at me. Just me. Plain grey me." Card "The pretty thing" | Polaroid camera ("Keep the camera. I don't need it now." The only way to get the polaroid) |
| 6 | The Fast Day | pearls | Augustin, turtle | Augustin dreamed all his life of being fast. Once he finally is, he misses the years of wanting it, so he gives Miko the kite to go back to being slow and hungry for something. | carry the kite bits (stick, paper, string), lift the kite (4 gusts), run beside him as it pulls him | "Ninety years I wanted that. The wanting was the good part." Card "Slow again" | Kite |
| 7 | The Last Note | pearls | Pique, hedgehog | Pique's lullaby has a missing note. Miko goes far across town and barks at an ordinary dog, who barks back and trots off. Back at Pique's: "Hey! Do that sound again!" She barks again: "Yes, yes! That's it! That's the missing sound!" The missing note was the sound of a friend calling back. | find 3 sounds (drip, creak, ting), play them on the beat, callback: the town dog at 255, 305 (about 390 m on foot), back to Pique, bark, bark again | "Not the dog. The answer. Someone far away, calling back." Card "Someone calls back" | Recorder flute |
| 8 | The Mixed-Up Show | branching (3 endings) | Pistache, piglet (he) | The festival's stage hand, in charge of something huge to a piglet and humanly tiny: keeping the cables untangled. All his life he dreamed of being on stage. | backstage: plug 4 cables into their colours (plugs now 17 to 19 m out), sound check on the beat. "There's a spot open. Want it?" | Step into the spotlight ("In the light"), stay backstage proud of his work ("Backstage"), or go up together, Miko howls beside him ("Two voices") | Smiphone |
| 9 | The Night Monster | branching (2 endings) | Sol, iguana | Old Sol swears a monster scratches at his window every night. Miko tracks it down: only a branch in the wind. Sol already knew: he made the monster up so someone would come and sit with him at night. | follow 3 scratch marks (find), the scratching by his window: a swaying branch, walk up and X (reveal) | Miko stays until he falls asleep ("Till he sleeps"), or terrible jokes until morning ("Till morning") | Lantern (id `lantern`, was the bubble wand) |
| 10 | Counting Stars | branching (2 endings) | Lin, panda | Lin counts the stars every night and always loses count at twenty-three. Miko counts with her and they stick at the same spot. It is the years since her mum taught her to count them. She loses count on purpose so the counting never has to end. | blow out her 4 lanterns, count the stars on the beat | Finish together, all of them, "Hi, Mum" ("All of them"), or start again from one ("From one") | Telescope |

## Where they happen (world x, z; activity spots are offsets from the start, moved onto open ground)
| Quest | Friend's home | Start (map label) |
|---|---|---|
| Welcome Party | 278, 112 | 290, 112 "The party pole" |
| Tail Tale | 9, 329 | -20.5, 323.7 "The crow's nest" |
| Too Small to Play | 620, -431 | 631.6, -430.8 "Nonna's goal" |
| Pie Night | -426, 321 | -394.7, 339.4 "Rémi's corner" (the bakery: offset 424.2, 106.4) |
| First Morning | 475, 708 | 475.2, 598.3 "Colette's nest" |
| The Fast Day | 346, 626 | 391.3, 703.5 "Augustin's grass" |
| The Last Note | -36, 488 (Rue McGill and Saint-Paul) | -37, 489 "Pique's bush" (the dog far across town: 255, 305) |
| The Mixed-Up Show | 285, -310 | -238.3, 693.6 "Backstage" (behind the festival stage, js/festival.js FEST.W(0, -20)) |
| The Night Monster | -34, -25 | -82.1, -12.5 "Sol's wall" |
| Counting Stars | 79, -402 | 103.6, -445.6 "Lin's grass" |
Starts were picked on open walkable ground (a 12 m ring all walkable) with a route from home.

## Friends
Sizes are 1.85 times the data size (Lin 1.6, Bobo 1.65), questnpc.js GROW. Steps are a soft tick heard within 7 m.

## Saves
`miko.quests.v1` keeps `done`, `offered`, `met`, `active`. Quest ids did not change, so done stays done. A save from round 1 or 2 (no `v: 3`) starts a half-done quest again from its first step (the step lists changed) and clears `failed`. Endings are new names (stage, back, howl, stay, jokes, finish, again): an old `done` value is only shown as done, never read as a flag.

## Dev
Dev panel: "all quests done" (`window.__mikoDev.quests`, layered over the save) and "play a quest" (teleports to the start and calls `__mikoQuests.start(id)`). Also `__mikoQuests.offer(id)`, `abort()`, `isDone(id)`, `reset(id)`, `showRoute(x, z, label)`.

## Item ids (match js/inventory.js)
`synth`, `frisbee` (was `laser`), `ball`, `skateboard`, `camera`, `kite`, `recorder`, `smiphone` (the bag calls it `phone`), `lantern` (was `bubbles`), `telescope`. inventory.js maps the old ids to the new tools.
