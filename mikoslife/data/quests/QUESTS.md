# Quests: ten animal friends (2026-12-13)

Data: `js/questdata.js` (NPCS, QUESTS, ITEMS, TYPE_COL). Every spot below is a real place already built in the game (events.js `ev(...)` frames and discovery.js LORE), world x,z.

Colour by type: linear amber `#ffb547` (quick, bright), string of pearls sea glass `#7fd6c2` (main thread with side beads), branching lilac `#c48cff` (deepest, choices pick the ending).

Rules kept: no combat, no magic beyond animals talking, plain warm lines, no em dashes, no semicolons. Each quest has a lightbulb moment (a mundane thing turns out to mean everything), an opening shot and a closing shot.

## The cast and their bonds
| NPC | Species | Gait | How they call Miko | Home | Bonds | Hidden life |
|---|---|---|---|---|---|---|
| Bobo | monkey | bouncy, 1.6 / 5.2 m/s | chases from behind: "Hey. Wait a minute." | pond 278,112 | big brother to Pistache, Nonna taught him to sit still | his mother left the troop the day he was born, so no one sits alone in his circle |
| Pistache | piglet | tip-toe trot, skip every 4th step | sings off to the side | Saint-Amable 285,-310 | Bobo, shares crusts with Rémi | music sounds like the night she was saved from a market crate |
| Sol | iguana | slow, freezes, darts | whispers from a windowsill above | Place d'Armes -34,-25 | cousin Tico (not speaking) | ex-pet, heater broke, the spider shelters him every winter |
| Colette | pigeon | strut, short flights ahead | wing claps overhead | by Silo No. 5 475,708 | Augustin hatched her | waited a month for the dog on the mural |
| Augustin | turtle | 0.25 m/s, stops to look | shell taps that come slowly closer | Bota Bota market 346,626 | Colette, Lin (40 years of cards) | swam to Five Roses once too fast to see it |
| Tico | gecko | zip, stop, look, on walls | "Shh. Don't look. Keep walking." from a wall | Flyjin lane 9,329 | cousin Sol | lost Sol's red marble to a magpie |
| Lin | panda | rolling waddle, sits often | thump of her sitting down ahead | Champ-de-Mars cinema 79,-402 | Augustin, Nonna | grew up under a painted ceiling of stars |
| Pique | hedgehog | shuffling scurry, balls up | humming in the leaves, a sneeze | art alley 3,762 | Nonna owes him a song | going deaf, collects sounds to keep them |
| Rémi | raccoon kit | scampers, checks bins | tugs from behind, offers a bottle cap | Square-Victoria metro -426,321 | Pistache | family left the island without him |
| Nonna | otter | lope on land, floats | splash and "Hoo. Hoo." from the water | Grande Roue quay 620,-431 | Bobo, Lin, Pique | best goalkeeper the piers had, wants one more game |

Start points span the map: west (metro, Place d'Armes, Flyjin), centre (pond, Saint-Amable, Champ-de-Mars), east (Grande Roue), south and canal (art alley, Bota Bota, Silo).

## The quests
| # | Title | Type | Structure | Start | Places it shows | Reward |
|---|---|---|---|---|---|---|
| 1 | Pass the Aux | linear | In Medias Res | pond 278,112 | the monkeys' circle on Quai des Convoyeurs 468,102 (the song) | Mini synth (`synth`) |
| 2 | Red Marble | linear, **sneak** (running fails and ends it) | Heist | Flyjin 9,329 | film set on Récollets -98,300, Sol's sill | Laser pointer |
| 3 | Last Keeper | linear | Rule of Three | Grande Roue 620,-431 | big top and tallest man 630,-304, pier court 499,-317 | Soccer ball (`ball`) |
| 4 | Two Wheels Short | linear | Ticking Clock (lamps lighting) | metro -426,321 | fire lamps on Sainte-Hélène -72,401 | Skateboard |
| 5 | The Dog on the Wall | pearls | Bookending | Silo edge 475,708 | Miko mural on Silo No. 5 469,1005, beads at Bota Bota, BONJOUR, art alley | Polaroid (`camera`, the existing tool) |
| 6 | The Long Walk to Five Roses | pearls | Kishotenketsu | Bota Bota 346,626 | the Alchemist reading, the pier, Five Roses 462,1404 at dusk | Kite |
| 7 | The Last Sound | pearls | Chekhov's Mundanity | art alley 3,762 | fire lamps, Flyjin sign hum, Gibby's, the source 93,972 | Recorder flute |
| 8 | Backstage at Bonsecours | branching (3 endings) | Rashomon | Saint-Amable 285,-310 | lanterns on Saint-Vincent 296,-256, the DIY Domo show 239,-679 | Smiphone |
| 9 | The Spider Who Stayed | branching (2 endings) | Unreliable Narrator | Place d'Armes -34,-25 | the giant spider web on Saint-Antoine -182,42 | Bubble wand |
| 10 | Stars over Champ-de-Mars | branching (2 x 2 paths) | Reverse Bookend | cinema 79,-402 | Place Jacques-Cartier, the Clock Tower 851,-848 at midnight | Telescope |

## Lightbulb moments
1. The song they play is the one the friend who is gone always played. Miko's radio is not a fix, it is a seat in the circle.
2. The marble is Sol's. The heist was an apology.
3. The three tests were never for Miko. Nonna needed someone to let her play one more game.
4. The board is his brother's, known by its sticker. He gives it away anyway.
5. The sketch reads "for the dog who comes to look". Colette's long wait was for Miko, and the photo closes the frame on the same rail.
6. Augustin was the fastest thing in the canal and saw nothing. Slow is the point. He also hatched Colette, just by being slow.
7. The "boat whistle" from his first night was a kid's flute. The sounds he collected stay as feeling, the recorder buzzes against his face.
8. Three tellings of one lost phone: Bobo thinks she froze from fear, she froze from love. The choice is how she walks in.
9. The "monster" spider is the one who keeps him warm. Choose who he stays with.
10. The ceiling she grew up under was painted with stars. Real ones are better. Speak or stay quiet.

## Opening and closing shots
Written per quest in `questdata.js` (`opening`, `closing`, first and last `cine` steps). Most end on a cinematic. Pass the Aux and Two Wheels Short end on motion, Stars ends on the sky.

## Engine notes
- Step types: talk (timed lines, choices), goto (lead / follow / free, pace), sneak (watchers with cone and range, noRun, fail end), find, wait, cine (offsets from a spot plus height above ground, dolly via move, letterbox), give, if, ending, end.
- `who: 'p'` is a passer-by human line, said and gone.
- Choices set flags read by `if`. `ending` records the ending reached and queues its card.
- Coordinates for find and goto points in the canal walk (461,1180 and 430,1360) and the sneak path round -98,300 should be checked on foot in a test tab before tuning radii.

## Item ids (match js/inventory.js)
Existing tools: `camera` (Polaroid), `ball`, `laser`, `recorder`, `telescope`. Expected from the other session: `smiphone`, `synth`. New ids the inventory needs: `skateboard`, `kite`, `bubbles`. The quest engine guards `give` when an id is not registered yet.
