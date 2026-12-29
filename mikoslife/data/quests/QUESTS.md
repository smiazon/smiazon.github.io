# Quests: The Blue Mitten (2026-12-28)

Data: `js/questdata.js` (NPCS, QUESTS, ITEMS, TYPE_COL). Engine: `js/quests.js`. The missions' own games: `js/questgames.js` (older small activities still in `js/questplay.js`). The friends in 3D: `js/questnpc.js`. Pen, drawings and thoughts: `js/questpen.js`, `js/questart.js`. The sketchbook (K): `js/questbook.js`. The way home: `js/questend.js`.

## The story under the stories
Emily dropped one blue wool mitten in the snow this morning. Miko finds it and wants to bring it home, because somebody's hand must be cold. Everyone she helps needs a bit of the wool, so it gets shorter all day. Everyone she meets is keeping a place for somebody who is late.
In the middle a painter shows her the two of them as they stood that morning, one mitten each, holding the bare hands: nobody's hand was ever cold. She does not understand it, the player does. She gets home with a thread. On the couch: "Is that my mitten?" "It was." The last drawing puts the thread back on the needles.
Nobody dies. Nobody is bad.

## The missions
| # | id | Title | Who | Her part in it | Game (`kind`) | What goes wrong |
|---|---|---|---|---|---|---|
| 1 | q_mitten | One Mitten | nobody | chase it, bark it off a stranger's head, then stand still and it comes | wind | run while it circles her and it is off again |
| 2 | q_remi | Pie Night | Rémi, raccoon | carry five warm pies on her back: they lean in turns and cool, warm grates help, a gull sits on top | stack | boxes fall, cold pies go back to the last grate |
| 3 | q_colette | First Morning | Colette, pigeon | three pictures, each caught its own way, then tell a blind chick the colours by nose | snaps, nose | the cat runs, the balloon is too high, a photo of a coat |
| 4 | q_pique | The Last Note | Pique, hedgehog | stand still to see the song on the ground, play along, hold the empty note | listen, ringplay | a can, a drip, a clock. A note let go too soon |
| 5 | q_pose | Sit Still | the painter | hold a pose with an itch, scratch only when nobody looks. The turn of the story | pose | an extra leg in the picture |
| 6 | q_pistache | The Mixed-Up Show | Pistache, piglet | bring four cables home without crossing any, the last one is live | lines | they touch, or the spark catches her |
| 7 | q_sol | The Night Monster | Sol, iguana | light makes the shadows small, the biggest is her own, then no light at all, only warmth | shine, dark | Sol faints |
| 8 | q_lin | Counting Stars | Lin, panda | stars come out while she keeps still, then draw a shape of your own | stars | they go back in |
| 9 | q_home | The Day They Met | all of them | the friends run home with her, she barks at the door | questend.js | nothing |
q_mitten opens the others. q_pose waits for three friends. q_pistache and q_sol have a choice near the end, so does q_lin.

## How a quest is found
Rémi starts by himself when she walks near. The others call first and X talks, then the place to meet goes on the map with its route. The painter's square is on the map after three friends. The tracker (top left) has one line of goal and a count. Twenty seconds without getting anywhere gives a drawn thought or a second hint.

## Steps
`cine` (a shot: `from`, `to`, `move`, `rel` in her own frame, `fx` a light that goes with it), `talk`, `play` (`kind` above, `keep` leaves its things standing till the end, `set` puts them back after a load), `wool` (a row of the mitten goes), `goto`, `scene`, `night`, `wait`, `think`, `do`, `if`, `ending`, `give`, `end`.
A game may ask its kit for a lamp: `K.lamp(x, y, z, colour, strength, reach)` borrows one of the town's lights, so nothing new is drawn, and it goes out with the kit. `clearView(camera, x, z, width)` each frame keeps strangers out of a shot.

## The drawings
One for each mission, drawn in code with a wobbling pen (8 pictures a second), over the live world, never in the way. They collect in the sketchbook on K. Lin's holds the shape the player drew. `data/console/sim/qart.html` shows them all.

## Saves
`miko.quests.v1` keeps `done`, `offered`, `met`, `active`, `flags`, `art`. Ids from before stay done. A story that is no longer there is let go. One begun before the mitten was found waits on the map.

## The check
`data/check_quests.js`: `await C.one('q_remi', { fail: 1 })`, `{ cut: 1 }` (leaves in the middle, loads, goes on), `{ again: 1 }` (from the sketchbook), `C.all()`, `C.oldSaves()`. It walks and presses like a player and lists what is wrong. Test page: `data/console/sim/sqgo.js` (REEL puts a whole story on one sheet, BATCH does a round).

## Dev
Dev panel: "all quests done" and "play a quest". `__mikoQuests.start(id)`, `offer(id)`, `abort()`, `isDone(id)`, `reset(id)`.

## Item ids (match js/inventory.js)
`skateboard`, `camera`, `recorder`, `synth`, `smiphone` (the bag calls it `phone`), `lantern`, `telescope`.
