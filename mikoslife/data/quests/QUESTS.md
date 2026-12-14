# Quests: ten animal friends (2026-12-13, round 2)

Data: `js/questdata.js` (NPCS, QUESTS, ITEMS, TYPE_COL). Engine: `js/quests.js`. The small activities: `js/questplay.js`. The friends in 3D: `js/questnpc.js`.

The owner's brief for round 2: the old lines "dont make any sense". Make each story personal to its animal, not about the map. A hook in the first seconds, a simple want, things to do with your paws, one clever turn, a warm ending. Obvious what to do. GTA-style giving: talk, the start goes on the mini map and the map, click it on the map to see the way. Animals bigger, their steps soft.

Colour by type: linear amber `#ffb547` (quick, starts by itself), string of pearls sea glass `#7fd6c2` (one thread, beads along it), branching lilac `#c48cff` (a choice picks the ending).

Rules kept: no combat, no magic beyond animals talking, short plain lines a 10-year-old follows, no em dashes, no semicolons, no street names in any line.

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
| carry | walk into a thing to pick it up (it rides in Miko's mouth), walk it to the glowing ring | Bobo balloons, Nonna goal posts, Rémi pie slices, Augustin kite bits |
| cables | plugs of four colours (blue, yellow, white, black: colours a dog tells apart) lie around, a row of sockets: each plug to its own colour. A cable runs from the spool to every plug | Pistache backstage |
| beat | a ring closes on a dot: X as it lands (Space works too) | Bobo party song, Pique's song, Pistache sound check, Lin counting stars |
| swing | an arrow swings over a bar: X while it is in the light | Tico stacking crates, Nonna penalties, Augustin lifting the kite |
| scent | warm puffs along the way: walk through them | Rémi finds the pie, Sol follows the monster |
| seek | a friend hides in a bush, the one that rustles: walk up to it, it runs to another | Sol finds the monster |
| photo | a frame in the middle of the screen: the thing in it, close: X (or the polaroid's own G) | Colette's three pictures |
| visit | go to each and X | Lin's lanterns |
| bark | bark (Z) | Pique's last note |
| tow | the friend runs for once, pulled by its kite: keep up | Augustin |
Older steps still in use: talk, goto, sneak (Tico, now "back a bit, try again" instead of a fail), find (a glint on the spot, and the nearest one left is the objective on the mini map).

## The ten stories
| # | Title | Type | Friend | Hook | Activities | The clever turn | Ending | Reward |
|---|---|---|---|---|---|---|---|---|
| 1 | Welcome Party | linear | Bobo, monkey | "Can you keep a secret? Big party. A surprise." | carry 3 balloons to the pole, tap the party song (6 beats), stand by the pole, eyes shut | The party is for Miko. She blew up her own balloons. | "Welcome home, Miko." Pistache and Rémi jump out. | Mini synth |
| 2 | Tail Tale | linear | Tico, gecko | "A crow took my tail. My actual tail." | sneak past the sleeping man with the torch (walk, stay out of the light), stack 3 crates (timing), climb to the nest | A crow chick sleeps in the tail like a scarf. And Tico's tail already grew back. "It always grows back. I forgot." | He lets the chick keep it. | Laser pointer (the crow kept it) |
| 3 | Too Small to Play | linear | Nonna, otter | "Bet you can not score on me." | carry 2 posts to make the goal, score 3 penalties (timing) | She let every shot in, on purpose. Her shy grandkits were watching from the water. Now they saw a small one win. | "Do not tell them." | Soccer ball |
| 4 | Pie Night | linear | Rémi, raccoon kit | "You dropped this." A bottle cap. "Do you smell pie?" | follow the pie smell, carry 3 slices (only three, the code) to his sisters' box | The crust says Rémi. The baker leaves it out for him every night. "I thought I was so sneaky." | "You are a little bit sneaky." | Skateboard (left by the pie) |
| 5 | First Morning | pearls | Colette, pigeon | "My egg hatches soon. She has never seen anything." | photos of three pretty things: a flower, a red balloon, a sleepy cat (one bead each), back to the nest | The chick hatches and sees Miko first. Baby birds love the first face they see. She thinks Miko is her mum. "Peep." | "Fine. You visit." | Polaroid camera |
| 6 | The Fast Day | pearls | Augustin, turtle | "Today I want to go fast. Just once." | carry the kite bits (stick, paper, string), lift the kite (4 gusts), run beside him as it pulls him | He goes faster than ever and sees nothing. "Stop. Please. Fast is nice. Slow is better. I saw you smile." | He gives the kite to the fast one. | Kite |
| 7 | The Last Note | pearls | Pique, hedgehog | "I lost my sleepy song." | find three sounds (drip, creak, ting), play them on the beat, then the last sound: bark | The last note of his lullaby, far away every night, was Miko barking on her walk home. "My song ends with you." | | Recorder flute |
| 8 | The Mixed-Up Show | branching (3 endings) | Pistache, piglet | "The big show starts soon. The cables are all mixed up." | backstage at the festival stage: plug 4 cables into their colours, sound check on the beat | The band's best song is the tune she hums backstage. They play her song every night. | Sing it alone ("Her song"), sing it together, Miko howls the high bit ("Two voices"), or listen from the side ("From the side") | Smiphone |
| 9 | The Night Monster | branching (2 endings) | Sol, iguana | "A monster scratches at my window every night." | follow the monster's smell, find it in the bushes (it runs twice) | The monster is Tico, his little cousin, too shy to say sorry, so he only scratched. | A terrible joke and a laugh ("The worst joke"), or sitting together ("Warm wall") | Bubble wand |
| 10 | Counting Stars | branching (2 endings) | Lin, panda | "I count the stars every night. I always lose count." | blow out her 4 lanterns, count the stars on the beat | The stars she counted are the town's windows. She was counting who was home. | Count again, and Miko counts too ("Who is home"), or look up and find one real star ("A real one") | Telescope |

## Where they happen (world x, z; activity spots are offsets from the start, moved onto open ground)
| Quest | Friend's home | Start (map label) |
|---|---|---|
| Welcome Party | 278, 112 | 290, 112 "The party pole" |
| Tail Tale | 9, 329 | -20.5, 323.7 "The crow's nest" |
| Too Small to Play | 620, -431 | 631.6, -430.8 "Nonna's goal" |
| Pie Night | -426, 321 | -394.7, 339.4 "The pie" |
| First Morning | 475, 708 | 475.2, 598.3 "Colette's nest" |
| The Fast Day | 346, 626 | 391.3, 703.5 "Augustin's grass" |
| The Last Note | 3, 762 | 89.5, 738.6 "Pique's bush" |
| The Mixed-Up Show | 285, -310 | -238.3, 693.6 "Backstage" (behind the festival stage, js/festival.js FEST.W(0, -20)) |
| The Night Monster | -34, -25 | -82.1, -12.5 "Sol's wall" |
| Counting Stars | 79, -402 | 103.6, -445.6 "Lin's grass" |
Starts were picked on open walkable ground (a 12 m ring all walkable) with a route from home.

## Friends
Sizes are 1.85 times the data size (Lin 1.6, Bobo 1.65), questnpc.js GROW. Steps are a soft tick heard within 7 m.

## Saves
`miko.quests.v1` keeps `done`, `offered`, `met`, `active`. Quest ids did not change, so done stays done. A save from round 1 (no `v: 2`) starts a half-done quest again from its first step and clears `failed` (the old sneak could fail Tico's for good).

## Dev
Dev panel: "all quests done" (`window.__mikoDev.quests`, layered over the save) and "play a quest" (teleports to the start and calls `__mikoQuests.start(id)`). Also `__mikoQuests.offer(id)`, `abort()`, `isDone(id)`, `reset(id)`, `showRoute(x, z, label)`.

## Item ids (match js/inventory.js)
`synth`, `laser`, `ball`, `skateboard`, `camera`, `kite`, `recorder`, `smiphone` (the bag calls it `phone`), `bubbles`, `telescope`.
