// ============================================================================
//  What the town's people say (2026-12-25, the owner: "make the humans say the most beautiful postive poetic inspiring thing, make the humans
//  speak related to the job or activity theyre doing and also depending on the place/street it should be related"). They do not talk to a dog
//  the way people do: Miko hears a small bright piece of what is in them. By their trade (society/jobs.js groups), by what they are doing
//  (npclife.js), by the street they stand on (world.js streetAt), by the hour and the season. Now and then (ARMOR) it comes right after
//  something went wrong: the blessing is what they hold up in front of it. All written for this game.
//  poem(b, {role, group, act, x, z, h, sea}) → a line, the one heard least lately.
// ============================================================================
import { streetAt } from './world.js';
import { CLK } from './daytime.js';

const JOB = {
  streetclean: ['I sweep the night off the stones, so the morning has somewhere to land.', 'Every street deserves to be found clean by somebody.', 'Leaves again. The trees keep writing, and I keep reading.'],
  waste: ['I carry away what a day has finished with. It walks lighter after.', 'Even the last bag of the night has seen somebody\'s birthday.'],
  snow: ['I dig a path no wider than two people, so they have to walk close.', 'Snow is only the sky asking everybody to slow down.'],
  roadworks: ['I mend the road at noon, and at midnight somebody gets home on it.', 'Under this street there is an older one, still going somewhere.'],
  building: ['I lay one brick, and somebody not yet born will lean on it.', 'We are building a window. The view was already here, waiting.', 'High up, the wind tells you the truth, and then it holds your coat.'],
  facade: ['This stone was a riverbed once. It still remembers how to hold light.', 'I wash two hundred years of rain from her face, and there she is, smiling.'],
  utilities: ['I follow a wire until it turns into somebody\'s kitchen light.', 'All day I listen to pipes. The city hums when it thinks it is alone.'],
  plumbing: ['Water only ever wants to go home. I just hold the door.', 'Somewhere upstairs a bath is running for a tired person. Good.'],
  electric: ['I touch two wires together, and a whole room remembers its colours.', 'I fix the lamp, and the dark takes one polite step back.'],
  glazing: ['Good glass is almost nothing. It lets the whole world in and keeps the cold out.', 'I put a piece of sky back into the wall today.'],
  roofing: ['From up here every chimney looks like somebody waving.', 'I keep the rain out of a room where two people are being brave.'],
  locks: ['Every key is a small promise that you can come back.', 'I open doors for a living. Nobody has ever been sad to see me.'],
  painting: ['The first coat is hope. The second one is patience.', 'I paint a name over a door, and suddenly somebody lives there.'],
  carpentry: ['The wood was a tree that liked company. So I made it a table.', 'Measure twice. Then trust your hands, they have been listening.'],
  moving: ['We carried a whole life down three floors today, and nothing beautiful broke.', 'The last thing out is always the lamp. The first thing in, too.'],
  cafes: ['I pour the morning into small cups, and people carry it away.', 'Steam goes up like a quiet yes.', 'Somebody always takes the seat by the window, and the window is always glad.'],
  bakery: ['The bread wakes up before all of us, and forgives us for sleeping.', 'I fold the dough as if tucking somebody in.', 'Flour on my sleeves. I have been hugging the morning.'],
  restaurants: ['A plate is just a letter you are allowed to eat.', 'I salt the water like the sea my mother grew up beside.', 'Tonight every table is a small lit boat.'],
  terraces: ['Set one more chair. Evening always brings somebody.', 'The glasses are catching the sun and passing it down the table.', 'Nobody is ever late to a table outside.'],
  bars: ['I polish the glass until it can hold a whole evening.', 'People come in with a coat full of weather, and leave with a song.', 'Last call is only the night asking who will walk whom home.'],
  latefood: ['At two in the morning everybody is somebody\'s hungry child. Here, it is warm.', 'I keep one small light and a hot pan on for the ones still out there.'],
  foodtrucks: ['My kitchen has wheels. It goes wherever people forget to be happy.', 'Listen, the onions are telling the whole block to come outside.'],
  streetfood: ['I sell something warm to hold. The eating part is extra.', 'Chestnuts open when they are ready. So do people.'],
  flowers: ['I wrap up a small piece of June, and somebody carries it to a sorry.', 'A man bought one tulip this morning, and he asked me to wrap it as if there were twenty.', 'Take the bent one. It was leaning toward somebody.'],
  souvenirs: ['They come for a magnet, and go home with the whole river in a pocket.', 'Every postcard says the same thing. I wish you were standing here.'],
  icecream: ['The best things in life drip on your wrist.', 'One scoop, and a grown man turned seven again in front of me.'],
  markets: ['This tomato spent the whole summer practising red.', 'I grew these where you can hear nothing but bees and one far bell.', 'Hold it to your nose. That is what patience smells like.'],
  flea: ['Everything here was loved once. I only help it get loved again.', 'A lamp nobody wanted, and tonight it will light somebody\'s soup.'],
  buskers: ['I leave the case open. Mostly people drop their hurry in it.', 'I play for the third floor, left window. Somebody dances up there.', 'The song knows the way. I just walk behind it.'],
  streetshow: ['For one second the whole crowd forgot to breathe, and then we all did it together.', 'I drop it on purpose, so that catching it means something.'],
  circus: ['Falling is just flying that has made up its mind.', 'The rope only asks one thing of you. The next step.'],
  dance: ['My feet knew before I did. They usually do.', 'Two people, one song, and a street kind enough to be a floor.'],
  theatre: ['Every night I pull one rope, and a whole forest comes down from heaven.', 'The dark before the curtain is the kindest dark there is.'],
  painters: ['I came to paint the street, and the light sat down for me.', 'Nobody is hard to draw once you find where they keep their laugh.', 'I leave a little of the paper bare, so the morning can get in.'],
  murals: ['I am giving this wall something to dream about.', 'Forty feet of blue, and a child told me it needed a fish. She was right.'],
  crafts: ['The clay remembers every hand that was ever gentle with it.', 'One stitch, and then one more. That is how you make warm.'],
  galleries: ['I guard a painting of the sea. On quiet days I can hear it.', 'Stand here long enough, and the picture starts looking back kindly.'],
  photo: ['I wait for the second when people forget their faces and just shine.', 'The light goes round the corner at six, and I go with it.'],
  film: ['We made it rain for one minute so that a kiss would make sense.', 'Quiet, please. Somebody is about to be honest.'],
  media: ['I went looking for the news, and an old man showed me his roses.'],
  tourism: ['I flew all night to stand on a street that felt like remembering.', 'We got lost, and that is where all the good photos are.', 'I do not know a word of what they are singing, and I am crying a little. It is lovely.'],
  tours: ['On your left, four hundred years. On your right, somebody\'s breakfast.', 'I tell the same story every day, and every day the bell rings in the right place.'],
  caleche: ['Hooves on stone. The oldest song this street knows.', 'She gets the brush first and I get my soup after. That is what love looks like.'],
  hotels: ['I hold the door for people arriving in the middle of their lives.', 'Fresh sheets are a way of saying you can put it all down now.'],
  metro: ['Under the river, a thousand strangers lean the same way at the same time.', 'The last train always waits one second longer than it should. I make sure.'],
  buses: ['I drive a warm lit room through the dark, and everybody gets home in it.', 'She waves at my bus every morning. I plan my whole day around it.'],
  taxis: ['Everybody in my back seat is on the way to somebody.', 'I know forty ways to the airport, and one way to cheer you up. The river.'],
  cycling: ['On a bicycle, even a small hill comes with a present on the other side.', 'My legs are tired in the way that means the sky was good.'],
  delivery: ['I ring, I leave it, I go. Somewhere behind me a stranger is grinning.', 'All day I carry other people\'s good news. Some of it rubs off.'],
  trucking: ['I bring in the oranges at five, while the city is still dreaming of them.'],
  retail: ['I turn the sign to Open, and the street takes off its hat.', 'I dress the window for the person who will never come in, and stops anyway.'],
  fashion: ['A good coat is a hug that learned to stand up by itself.', 'I mend the elbow, and leave the story in.'],
  books: ['Every book here is somebody saying, wait, listen, I was there too.', 'Take it home. It has been hoping for rain and a chair.'],
  grocery: ['I stack the pears like little lamps.', 'Milk, eggs, and a small talk about the moon. That is what the corner is for.'],
  pharmacy: ['I count out small white moons, and hope each one brings somebody a morning.', 'I clean your glasses, and the leaves come back one by one.'],
  hair: ['People close their eyes in my chair, and put the whole week down.', 'I sweep up what they were, and off they go, brand new.'],
  offices: ['Thirty floors of windows, and I came down here to stand near one tree.', 'I had a very important email. Then the sun came round the corner.'],
  tech: ['All day I ask a machine to be kind, and tonight it said good evening.', 'I closed the laptop, and the world loaded at once. So sharp. So blue.'],
  finance: ['I count for a living. I have never got to the end of a sunset.'],
  law: ['Two people shook hands today, and meant it. I still have the pen.'],
  cityhall: ['They said yes at two o\'clock, and every pigeon in the square stood up.', 'I stamp the paper, and a street gets its trees.'],
  health: ['At four in the morning I warm the blanket first. Nobody asks me to.', 'Somebody took their first step again today. The hallway clapped.', 'I carry other people\'s fear for a while. It is lighter in two hands.'],
  emergency: ['We come running toward it. Then we stay until you laugh.', 'Quiet night. The best sound a siren ever makes.'],
  security: ['I walk the dark halls so that somebody\'s dream has a door on it.', 'My whole job is that nothing happens. Look at it, all this nothing, shining.'],
  parking: ['I tore up the ticket. The flowers on the seat said hospital.'],
  education: ['A small hand took mine at the crossing, as if I were a railing on the world.', 'I teach them letters, and they write me weather.'],
  students: ['We know nothing yet. You should see how far it goes.', 'I read one good sentence today and had to stand up.'],
  families: ['She counts every step out loud. I had forgotten that steps were worth counting.', 'He fell asleep on my shoulder. I am walking home the long way.'],
  retirees: ['I have all the time in the world now, and I am spending it on this bench.', 'I lost the game and won the afternoon.', 'I was in a hurry for fifty years. It turns out it was all right here.'],
  religion: ['I light one candle for the names I know, and one for the ones I don\'t.', 'The bell is only bronze until somebody needs it.'],
  faiths: ['We leave our shoes at the door, and most of the noise with them.', 'There is always one more place on the carpet.'],
  port: ['A ship comes in with its lights on, like somebody carrying a cake.', 'The river does all the lifting. We only tie the bows.'],
  river: ['The water never asks where you have been. It says come on, then.', 'I cut the engine, and the whole river takes my hand.'],
  parks: ['I planted this one the year my son was born. They are both taller than me.', 'The bees go out with nothing and come back with summer.'],
  animals: ['Six leads in one hand. I have never been so gladly pulled.', 'They forgive you before the door is even closed.'],
  nature: ['Be still long enough, and a small brown bird decides you are a tree.', 'That light left its star before my grandmother was born, and it came here, to my eye.'],
  sport: ['One more lap. My heart is knocking to say it likes it here.', 'Breathe in the park. Breathe out the week.'],
  ballgames: ['For one second the ball was the moon, and all of us were looking up.'],
  winter: ['The ice sings under you if you go gently.', 'We made a man out of snow, and he has the kindest face on the street.'],
  skate: ['I fell nine times. The tenth one had wings on it.'],
  nightlife: ['We walked out into the cold still glowing, like coals with coats on.', 'My ears are ringing, and it is the sound of having been there.'],
  festivals: ['Ten thousand people, one chorus, and nobody was alone for four minutes.', 'I carry cables in the dark, so that somebody can stand in the light.'],
  winterfest: ['I sell chocolate to people with no feeling in their noses. Then I watch it come back.'],
  outreach: ['I hand out soup and learn names. The names are the warm part.'],
  ads: ['Four hundred people walked by, and one of them said thank you. I am going to live on that.'],
  realestate: ['She stood in the empty kitchen and laughed. I knew it was her house.', 'From my balcony I know everybody by their walk.'],
  museums: ['There is a child\'s shoe behind the glass, still a little open, as if she had just kicked it off.', 'I turn off the lights and say goodnight to four centuries.'],
  libraries: ['The quietest room in the city, and it is full of people calling out to you.'],
  music: ['We tune up, and for a moment every string agrees on being alive.'],
  cinema: ['The film ends, and nobody moves. We are all still flying home.'],
  surveying: ['I measured the whole street, and it came out longer when the sun was low.'],
  cars: ['I listen to the engine like a chest. There. It wants to go home.'],
  repair: ['It stopped in 1962. This morning it ticked, and an old woman held my hand.'],
  drinks: ['This wine is one warm hill, from one good year, still talking.'],
  occult: ['Your future is a door with light under it. Everybody\'s is.'],
};
const ACT = {
  read: ['One more page. Somebody is about to be forgiven.', 'I look up from the book, and the park is still going on, and I love them both.'],
  phone: ['My sister sent me the sea. Eleven seconds of it. I have played it six times.', 'I typed I miss you, and for once I did not delete it.'],
  eat: ['Bread, sun, a wall to lean on. Kings had less.', 'I always save the last bite for whoever is watching.'],
  pigeons: ['I throw a handful of bread, and the whole square comes down like applause.', 'They know my coat. It is a fine thing, to be known by your coat.'],
  doze: ['I was a boy on a boat just now. Give me one more minute of river.'],
  sketch: ['I draw the roof, and the roof holds still for me like a good friend.', 'If you look at anything long enough, it starts to thank you.'],
  coffee: ['Both hands around the cup, as if it were a small bird.', 'First sip. The day forgives me for yesterday.'],
  couple: ['We had the same umbrella and the same way home, and then we had the same home.', 'I told her the stars were nice. I was not looking at the stars.'],
  friends: ['Thirty years, and she still laughs before I get to the end.', 'We said one drink. That was four stories ago.'],
  knit: ['It will be a scarf by the time you are cold.', 'Every stitch, I think of the neck it is for.'],
  call: ['I can hear your kitchen from here, Mama. Leave the tap running. I like it.', 'No, nothing happened. I only wanted your voice for a while.'],
  watch: ['Sit. The whole world is walking by, and it is free.', 'I watch the doors open. Every one of them is somebody arriving.'],
  night: ['The city has taken off its shoes. Listen how softly it goes.', 'Everything is closed, except the sky.'],
  cards: ['He cheats, and I let him. That is what the game is for.'],
  workout: ['My arms are shaking like new leaves. I think I am growing.'],
  curb: ['This kerb is the best seat in the house. The house is the evening.'],
  quay: ['I tell the river one thing I am proud of, and it carries it to the sea.', 'My feet over the edge, like when I was seven and sure of everything.'],
  picnic: ['We forgot the forks. It is the best thing we ever forgot.', 'Lie back. The clouds are doing the whole zoo today.'],
  sun: ['The sun came ninety million miles, and stopped on my face.', 'Warm on the inside of the eyelids. That is the colour I want my kitchen.'],
  calm: ['In. Out. The tree and I have been trading for an hour.'],
  jog: ['I run past my old window, and wave at who I was.', 'Left, right, left. I am a drum the morning is playing.'],
  taichi: ['We move like water that has nowhere it would rather be.', 'I push the air, and the air bows back.'],
  dance: ['The street is a floor, if you ask it nicely.'],
  busker: JOB.buskers, audience: ['We do not know each other, and we are all humming the same bit.', 'I came out for milk. I am staying for this.'],
  juggler: ['The trick is to let each thing go, and trust it to come home.'],
  painter: JOB.painters,
  photo: ['Hold that. You will want this light back one day.', 'I took one picture, and then I just looked. The looking was better.'],
  selfie: ['Squeeze in. I want proof we were this happy.'],
  film: ['Keep filming. She is laughing with her whole back.'],
  map: ['The map says turn left. The music says right.', 'We are exactly nowhere, and it is beautiful here.'],
  kid: ['I found a stone shaped like a heart, and one shaped like a stone. I kept both.', 'When I am big I am going to be a bridge.'],
  tour: JOB.tours, birds: ['It sang four notes and left. I have been rich all morning.'],
  stars: ['Pick one and be kind under it. That is all they ask.', 'They have been shining all day. We only needed the dark to notice.'],
  shoe: ['Stop, tie your lace, look up. That is how I found this street.'],
  cross: ['Red light. A gift. Look at everybody\'s faces.'],
  smoke: ['I came out for the air, really. And for that strip of evening up there.'],
  wall: ['This wall has held up every tired person in the neighbourhood. It has never complained.'],
  boxes: JOB.moving, clean: ['I wipe the window, and the whole street comes in, polished.'],
  sweep: JOB.streetclean, vendor: JOB.streetfood, waiter: JOB.terraces, delivery: JOB.delivery,
  chat: ['Say that again. I want to keep it.', 'We stood here to say goodbye, and it has been an hour.', 'You have your father\'s laugh. I thought that sound was gone.'],
  work: ['I love the minute after the work is done, when it stands there by itself.'],
  dog: ['He finds one stick, and it is the best day of his life. Every day.', 'She pulls me toward everything I would have missed.'],
  kids: ['They have invented a game with no losers. Nobody tell them.'],
  crowd: ['Everybody\'s face is lit from the front. We look like a field of lamps.'],
  festival: ['Turn it up. My heart wants to be able to sing along.', 'The bass goes through the ground, and the ground says yes.', 'A stranger lifted me up so I could see. I saw everything.'],
};
/* the street under their feet. First match wins */
const STREET = [
  [/saint-paul/i, ['Four hundred winters have walked this street, and it still smells of bread.', 'May your paws always find the warmest stone.', 'Every window on Saint-Paul is a small theatre, and tonight they are all playing.', 'The stones here are round from other people\'s hurry. Take your time on them.']],
  [/jacques-cartier/i, ['The whole square leans gently down to the river, like somebody listening.', 'Flowers have been sold on this slope longer than anyone has been sad on it.', 'A square is just a room where the ceiling is the evening.']],
  [/commune/i, ['On this side of the road, the city. On that side, everywhere else.', 'The river goes by like an old friend who never needs to talk.', 'Trains, gulls, bells. The Commune hums all of it under its breath.']],
  [/notre-dame/i, ['Inside there, the ceiling is blue with gold stars. Somebody painted a night you can keep.', 'The two towers have names. Perseverance and Temperance. I am a bit of both today.', 'Noon, and the big bell goes. My soup shakes in the spoon. I love this street.']],
  [/place d.armes/i, ['The bank has its pillars and the church has its towers, and the pigeons own them both.', 'Three hundred years look at each other across this square, and get along.']],
  [/saint-fran.ois-xavier/i, ['Behind this door they are practising a goodbye, and every night it goes better.']],
  [/saint-amable/i, ['It is so narrow here that everybody has to be a little kind.', 'The painters hang the whole city on one small wall.']],
  [/saint-vincent|saint-claude/i, ['This little street only exists so that you can find it.']],
  [/bonsecours/i, ['The silver dome is the first thing the sailors saw. It still practises shining.', 'In the chapel the lamps are little ships. Somebody hung one for each safe return.']],
  [/berri|gosford|saint-louis/i, ['Up the hill, the city. Down the hill, the sky lying flat on the water.']],
  [/mcgill/i, ['Every building on McGill once waited for a ship. They still stand very straight.']],
  [/saint-pierre|normand/i, ['Behind that wall, long ago, there was always a bed for whoever knocked.']],
  [/youville/i, ['They still call these the stables. On warm evenings I could swear they smell of hay.', 'A small river used to run here. They put a square on top of it, and it hums.', 'This square keeps its voice down, and you can hear yourself turning gentle.']],
  [/saint-jacques/i, ['I sang one note in that hall when it was empty. The guard took his cap off.']],
  [/duke|nazareth|queen|prince|william|wellington|ottawa/i, ['There were factories here. Now there is somebody on the third floor learning the cello.', 'Brick holds the sun long after everybody else has let go of it.']],
  [/mill|quai|pier|bassin|canal|peel/i, ['The old silos are empty, and the pigeons have made a cathedral of them.', 'The water is carrying the whole skyline, and it is not even tired.']],
  [/saint-antoine|viger/i, ['The trains used to come in right here, full of people about to begin.']],
  [/de la gaucheti.re|chinatown|clark/i, ['The lanterns are red so that luck can find the door.', 'Somebody upstairs is folding dumplings like small sleeping birds.']],
  [/sainte-catherine|maisonneuve/i, ['Every bulb on Sainte-Catherine is saying the same thing. Come in, come in.']],
  [/place des arts|jeanne-mance|bleury/i, ['Hold the quiet until the sun folds back, and then listen. Somebody is tuning.']],
  [/saint-laurent/i, ['This street splits the city in two, and spends its whole life introducing them.']],
  [/saint-denis/i, ['Every stair on Saint-Denis goes up to somebody reading by a window.']],
];
const HOUR = {
  dawn: ['The sky is the colour of the inside of a shell. Nobody has spoken yet.', 'Good morning to the first gull and the last star, who are sharing the same roof.'],
  dusk: ['The windows are coming on, one by one, like people remembering each other.', 'Now everything is the colour of honey, and nobody has to pay for it.'],
  night: ['If you are still awake, so am I. That makes two lamps.', 'Whoever left that window lit, thank you. I steer by it.'],
};
const SEASON = {
  winter: ['It is so cold that every word comes out wearing a little cloud.', 'The snow has put its hand over the whole city and said, shh, sleep.'],
  fall: ['The trees are letting go of everything, and look how beautiful they are about it.'],
  spring: ['One crocus, by the bins, dressed for a wedding.'],
  summer: ['The evening is so long that it forgot to end.'],
};
/* politeness as armour: what just happened to them, and then the blessing they hold up in front of it */
const ARMOR = ['That was my coffee. All of it. Well. The cobblestones were cold too.', 'I missed the last train. So the whole moon is mine, then.', 'Forty hours this week. I am so tired I can hear colours. They are kind ones.', 'My heel broke on the third step. I have been a bit taller than this, and it was not better.',
  'They gave the job to somebody else. May she love that window as much as I did.', 'It is raining in my shoe. Only the left one. The right one says it is a lovely evening.', 'I dropped the whole tray. For a second it sounded like bells.', 'I have not slept, no. But I saw the sun arrive, and it waved.',
  'He is not coming. It is all right. The table is lovely, and I ordered the good dessert.', 'I am fine. I am fine. Look, even the puddle has a sky in it.', 'My hands are shaking a little. They have been holding a lot up. They do it well.', 'I cried in the elevator, and then a stranger held the door like it was made of gold.'];
/* bumped into */
const BUMP = ['Oh. A little warm wind with ears.', 'Go on, small arrow. Somebody is waiting for you.', 'Oh! For a moment I was seven.', 'May everything you run at be glad to see you.', 'Excuse me, little comet.'];
/* and anywhere */
const ANY = ['May the road go down just when your legs are tired.', 'May somebody leave the light on for you tonight.', 'You can be new again at any corner. This one, for example.', 'I kept one good minute from today. Here it is. You are in it.', 'There is always one more kindness in the pocket. Check the other pocket.', 'Go gently. Everybody here is carrying something you cannot see.', 'I lost an earring on this street in June. I still look. I have found four that are not mine, and I have made two friends.'];

const HEARD = new Map(); let N = 0; const lastOf = new WeakMap();
function least(pool, b) { let best = [], bt = 1e9; const prev = b && lastOf.get(b); for (const t of pool) { if (t === prev && pool.length > 1) continue; const w = HEARD.get(t) ?? -999; if (w < bt) { bt = w; best = [t]; } else if (w === bt) best.push(t); }
  const t = best[Math.random() * best.length | 0]; if (t) { HEARD.set(t, ++N); if (b) lastOf.set(b, t); } return t; }
const near = p => p.reduce((m, t) => Math.max(m, HEARD.has(t) ? N - HEARD.get(t) : 999), 0);/* (how long ago the stalest of a pool was heard) */
/* a shop's own trade, by its name */
const TRADE = [[/caf|coffee|tea|espresso/, 'cafes'], [/baker|boulang|bagel|patis|pie|dough/, 'bakery'], [/ice|gela|candy|choco|sweet/, 'icecream'], [/bar|pub|wine|brew|cave/, 'bars'], [/resto|restau|bistro|grill|pizza|sushi|noodle|burger|kitchen|diner|food/, 'restaurants'], [/galler|art/, 'galleries'], [/hotel|inn|auberge/, 'hotels'], [/book|libr/, 'books'], [/flor|flower/, 'flowers'], [/souv|gift|post/, 'souvenirs'], [/cloth|fash|shoe|tailor|hat|bout/, 'fashion'], [/barb|hair|salon/, 'hair'], [/groc|dep|market/, 'grocery'], [/pharm|optic/, 'pharmacy'], [/music|record/, 'music'], [/craft|pott|jewel|glass|leather/, 'crafts'], [/watch|clock|repair/, 'repair']];
const shopJob = a => { const t = TRADE.find(q => q[0].test(a)); return JOB[t ? t[1] : 'retail']; };
export function poem(b, o = {}) {
  if (o.bump && Math.random() < 0.75) return least(BUMP, b);
  const act = String(o.act || '').replace(/_shy$/, ''), P = [];
  const own = o.group && JOB[o.group] || ACT[act] || (/^shop_/.test(act) ? shopJob(act) : null); if (own) P.push([5, own]); if (o.group && ACT[act] && own !== ACT[act]) P.push([2, ACT[act]]);
  let st = ''; try { st = streetAt(o.x, o.z) || ''; } catch (e) {} const S = STREET.find(q => q[0].test(st)); if (S) P.push([own ? 2.6 : 4.5, S[1]]);
  const h = o.h ?? CLK.h ?? 12; const H = h >= 5 && h < 7.5 ? HOUR.dawn : h >= 18.5 && h < 21 ? HOUR.dusk : h >= 21 || h < 4 ? HOUR.night : null; if (H) P.push([0.9, H]);
  if (SEASON[o.sea]) P.push([0.5, SEASON[o.sea]]); P.push([0.8, ARMOR], [own ? 0.8 : 2, ANY]);
  /* a pool heard through lately steps aside, so a small street does not repeat itself */
  let sum = 0; for (const q of P) { if (near(q[1]) < 14) q[0] *= 0.06; sum += q[0]; } let r = Math.random() * sum; for (const q of P) { r -= q[0]; if (r <= 0) return least(q[1], b); } return least(ANY, b); }
export const POEMS = { JOB, ACT, STREET, HOUR, SEASON, ARMOR, BUMP, ANY };
if (typeof window !== 'undefined') window.__poem = poem;
