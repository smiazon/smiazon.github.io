// ============================================================================
//  What Mark and Emily say at home after the ending (2026-12-13, the owner: "they LIVE in the flat"): to Miko when she comes to them (X),
//  to each other when one asks the other to do something, and the small talk while they sit together. js/homelife.js plays them.
//  Pet names: baby iggy, monkey, little princess, baby princess, skinny bunny. Plain, kind, no two the same back to back.
// ============================================================================
export const TO_MIKO = {
  Mark: [
    "Hi monkey. I love you", "There she is. My little princess", "I love you, baby iggy. Yes I do", "Who's the best girl in the whole flat? You are",
    "Come here, skinny bunny. Give me those ears", "You know I love you more than pizza, right?", "Baby princess, you got fur on my shirt. I don't care",
    "Hey monkey. Good adventure today?", "I love you so much it's a little silly", "Look at that face. Little princess face",
    "You're my favourite. Don't tell Emily", "Baby iggy, you smell like outside. Where did you go?", "I love you, skinny bunny. Always",
    "Those legs. How are you even real?", "Who's a little monkey? You're a little monkey", "Thank you for waiting for us. I love you",
    "You're the softest thing in Montreal", "Baby princess, want a treat? Our secret", "I love you to the moon and back, little one",
    "Hey, hey, hey. My girl", "You make this place a home, baby iggy", "Skinny bunny, stop looking at me like that. Okay, fine. Pets",
    "I love you. I love you. I love you", "My little princess. Mwah", "You're shaking. Cold? Come here, monkey",
    "The fish say hi, baby iggy", "Best day ever, because you're in it", "Baby princess, you're the boss of this house",
    "I love your little nose", "Who's my good girl? My iggy princess is", "Want to sit with me, monkey? Come on up", "I love you more every single day",
    "Skinny bunny. Tiny legs. Big heart", "You were so brave out there. I love you", "You live in my heart, baby iggy",
    "Hi baby. Hi. Hi. I love you", "If you were any cuter I'd have to call someone", "Little princess, you have the zoomies again",
    "Sleepy monkey. Big yawn", "I'd follow you anywhere, you know that?", "Thanks for being ours, baby iggy",
    "Hey skinny bunny. Hungry? Of course you are", "I love you, little princess. Now and always", "You're my whole world, monkey",
    "Baby princess, those ears are pure velvet", "Good girl. So good. I love you"],
  Emily: [
    "Hi baby iggy. I love you so much", "Come here, my little princess", "There's my skinny bunny", "Monkey, you're the cutest girl alive",
    "I love you, I love you, I love you", "Baby princess, look at those eyes", "Who's my sweet girl? You are", "Did you miss me? I missed you",
    "You're so soft. Like a little cloud", "I love you more than coffee. Don't tell anyone", "My heart, right here on four legs",
    "Baby iggy, your ear is inside out again", "Little princess, you deserve a crown", "Skinny bunny, eat something. Please",
    "Hi monkey. Hi hi hi", "You know you're loved, right? So loved", "I love you to pieces, baby princess", "Who's a good girl? The best girl",
    "Cuddle later, baby iggy?", "You're my favourite part of every day", "Look at that little face. I can't", "I love you, my little monkey",
    "Being good? You're always good", "You make everything better, little princess", "Kisses for the skinny bunny. Mwah", "Sweet girl. You're home",
    "I love you even when you steal my spot", "Baby princess, you're glowing tonight", "Thank you for finding us, baby iggy",
    "You're my little shadow. I love it", "I love you bigger than the whole sky", "Monkey, your paws are cold. Come here", "Oh, those eyes. Fine, you win",
    "You're perfect. Did you know that?", "Little princess, tell me about your day", "I love you, skinny bunny. So much", "Who's my baby? You're my baby",
    "Stay close tonight, okay? I love you", "Mark and I love you so much, baby iggy", "You're the sweetest little monkey there is",
    "Hi my love. Hi my little love", "Baby princess, you're so pretty it's unfair", "I love you more than yesterday", "Come snuggle, skinny bunny",
    "Forever my little girl", "Good morning, monkey. Or good night. I love you either way"] };

/* one asks, the other answers: [ask, answer] pairs, either of them asking */
export const ASK = {
  tea: [["Hey baby, want me to make us tea?", "Yes please"], ["Tea, love?", "Yes please. You're the best"], ["I'm making tea. Want one?", "Always"]],
  cookies: [["Want to bake cookies with me?", "Always. Chocolate chip?"], ["Cookies?", "Cookies"], ["Should we bake something?", "Yes. Cookies"]],
  smoke: [["Balcony break?", "Let's go"], ["Want to smoke on the balcony?", "Yes. I need that"], ["Little joint outside?", "You read my mind"]],
  cuddle: [["Come cuddle with me", "I thought you'd never ask"], ["Couch. You. Me. Now", "Coming"], ["I need a hug", "Come here"]],
  wine: [["Glass of wine?", "Make it a big one"], ["Wine?", "Yes please, love"], ["Should we open the red?", "Yes. Good idea"]],
  games: [["Want to play a game?", "You're going down"], ["Rematch?", "You'll lose again"], ["Video games?", "Yes. Loser does the dishes"]],
  dinner: [["Dinner time, babe?", "Yes. I'm starving"], ["Should we eat?", "Please. I'm so hungry"], ["Want to eat together?", "Of course"]],
  dance: [["Dance with me?", "Right here? Okay"], ["Come dance", "Only with you"], ["This song. Dance with me", "Yes"]],
  nap: [["Nap with me?", "Five minutes. Maybe ten"], ["Bed for a bit?", "Yes please"], ["I'm so sleepy. Lie down with me?", "Coming"]] };

/* small talk while they sit together: threads, each a real back-and-forth ([who, line] with M or E) */
const T = s => s.split("|").map(x => [x[0] === "M" ? "Mark" : "Emily", x.slice(2)]);
export const CHAT = {
  tv: [T("E Is this the one with the boat?|M No, that one is next week|E I love this part|M Me too"),
    T("M Want me to pause it?|E No, keep going|M Okay. Love you|E Love you more"),
    T("E Your feet are freezing|M Sorry. Warm them up?|E Fine. Only because I love you"),
    T("M Remember the first time we watched this?|E You fell asleep|M I was resting my eyes|E Sure you were"),
    T("E He's so dumb. I love him|M Me or him?|E Both"),
    T("E Pizza tomorrow?|M Yes. The good place|E The one on Notre-Dame?|M That's the one"),
    T("M The princess is snoring|E She's so cute when she snores|M Like you|E I don't snore|M Sure"),
    T("E Happy anniversary, baby|M Happy anniversary. Best years of my life|E Mine too"),
    T("M Want a blanket?|E Yes please|M Here|E Thank you, love"),
    T("E I had the weirdest dream|M Tell me|E Our baby bunny could talk|M What did she say?|E More treats"),
    T("M I love you, you know|E I know. I love you too"),
    T("E Did you call your mom back?|M Tomorrow. Promise|E Tell her I said hi"),
    T("M Cabin this summer?|E With the monkey?|M Obviously with our iggy|E Then yes"),
    T("E This show is so good|M Told you|E You did. I hate that|M You love me|E I do"),
    T("M Are you cold?|E A little|M Come closer|E Better"),
    T("E What should we name our next plant?|M Gerald|E No|M Gerald two")],
  tea: [T("M Is it too hot?|E Perfect|M Like you|E Stop it"), T("E You always make it right|M Two minutes, a little honey|E My favourite"),
    T("M This is the good tea|E The one from your sister?|M That one|E Remind me to thank her")],
  cookies: [T("E Did you preheat the oven?|M Uh. Yes|E Mark|M Doing it now"), T("M How many chips is too many?|E There's no such thing|M Correct answer"),
    T("E Don't eat the dough|M I'm not|E You are|M A little"), T("M They smell amazing|E Five more minutes|M Longest five minutes ever")],
  smoke: [T("M Look at the city|E It never stops|M I love it here|E I love you here"), T("E The stars are out|M Some of them|E Enough for me"),
    T("M Remember our first one?|E On the mountain|M You coughed for an hour|E You did too"), T("E Pass it back|M Bossy|E You love it|M I do")],
  cuddle: [T("E You're so warm|M Human heater|E My human heater"), T("M I could stay like this forever|E Then stay|M Okay"),
    T("E I love you so much|M I love you more|E Impossible|M Possible"), T("M Your hair smells nice|E New shampoo|M Keep it")],
  wine: [T("E Cheers, love|M Cheers. To us|E To us"), T("M This one is nice|E A little sweet|M Like you|E Okay, that one was cheesy"),
    T("E Remember Portugal?|M That little wine bar|E We should go back|M Next year")],
  games: [T("M No no no no|E Yes. Got you|M Rematch|E Anytime"), T("E Cover me|M I'm trying|E Try harder|M I love you|E Not now, cover me"),
    T("M How are you this good?|E Practice. And talent"), T("E We make a good team|M The best team")],
  dinner: [T("M This is so good|E Your recipe|M Then I'm a genius|E Eat, genius"), T("E How was your day?|M Better now|E Mine too"),
    T("M Pass the salt?|E Here|M Thanks, love"), T("E We should cook together more|M Every night|E Deal")],
  dance: [T("E You're stepping on my feet|M Part of the dance|E Sure it is"), T("M I love this song|E Our song|M Our song"),
    T("E Spin me|M Like this?|E Perfect")],
  nap: [T("E Just five minutes|M Mm|E Ten|M Mm hm"), T("M Night, love|E It's the afternoon|M Night anyway")] };

/* (2026-12-13, the owner: more to talk about) things one of them brings up, in any shared moment: each topic has a few wordings, so when it comes
   back round it isn't said the same way. {m} is Miko, always by a pet name (iggy, princess, baby bunny, iggy princess, monkey), never her name.
   Shows and games by name, talked about the way fans do, never their lines. walk: true is Emily's "should we walk her together?" */
export const MIKO_NAMES = ["iggy", "princess", "baby bunny", "iggy princess", "monkey"];
export const TOPICS = [
  { k: "work", v: [T("M Work has been tough lately|E Talk to me|M I just don't feel seen there|E I see you. All of you|M I know you do|E They'll catch up. You're good at what you do"),
    T("M Can I vent for a second?|E Always|M I work so hard and nobody notices|E I notice. Every late night|M That helps more than you know"),
    T("E You look far away|M Work stuff. I feel invisible some days|E Not here you're not|M Not here")] },
  { k: "song", v: [T("M Wanna hear my new song?|E Yes. Play it|M It's not done|E Play it anyway|M Okay. Don't laugh|E I would never. Oh, that chorus"),
    T("M I finished the bridge|E The new song?|M Want to hear it?|E Obviously|M Be honest|E Honestly, it gave me goosebumps")] },
  { k: "greenie", v: [T("M Did you give {m} her greenie?|E This morning|M She's been begging me like she didn't|E She's a little liar|M A cute little liar"),
    T("M Has {m} had a greenie today?|E Two. Don't tell|M Two?|E She did the eyes|M Fair. The eyes work on me too")] },
  { k: "teeth", v: [T("M Have you brushed {m}'s teeth?|E Last night|M She hates it|E She tolerates it for the chicken paste|M Smart girl"),
    T("E When did we last do {m}'s teeth?|M Sunday I think|E Tonight then|M I'll hold, you brush|E Teamwork")] },
  { k: "game", v: [T("M The game is coming along|E Miko's Life?|M I fixed the river today|E I can't wait to play it|M I can't wait to watch you play it|E Is the coffee table in it?|M Everything is in it"),
    T("M I coded {m}'s walk today|E Does she trot?|M She trots. And she sniffs|E I'm going to cry when I play it|M That's the plan")] },
  { k: "asia", v: [T("E I miss Japan|M The train with the mountain going by|E And the tiny convenience store dinners|M Best dinners of my life|E Kyoto in the rain"),
    T("M Remember the night market in China?|E The skewers|M You made me try everything|E You loved everything|M I loved you trying everything"),
    T("E Which was better, China or Japan?|M Don't make me choose|E Choose|M Wherever you were|E Cheater")] },
  { k: "trip", v: [T("M We need a vacation|E Europe?|M Europe. Then Colombia|E Coffee farms and the sea|M And you in a sundress|E Book it"),
    T("E Where next?|M Lisbon, then Paris|E And Colombia in the winter|M Medellín, Cartagena|E Who takes {m}?|M My parents. She'll be spoiled rotten")] },
  { k: "james", v: [T("M James called today|E How's he doing?|M Good. Him and Ari are thinking about a trip|E We should do a double date|M He'd love that"),
    T("E How are James and Ari?|M So cute it's annoying|E Like us|M Worse than us|E Impossible")] },
  { k: "andrew", v: [T("M Andrew texted from New York|E What's he up to?|M Same as always. Too busy|E Tell him to visit|M I did. He says spring"),
    T("E When is Andrew coming up?|M Maybe next month|E I'll make the good pasta|M He'll never leave")] },
  { k: "mkparents", v: [T("M My parents asked if we want dinner upstairs|E Tonight?|M Whenever. They miss {m}|E They miss {m}, not us|M Accurate"),
    T("E I saw your mom in the elevator|M Did she ask about the wedding again?|E She asked about {m}|M Of course she did")] },
  { k: "jordan", v: [T("E Jordan did the thing again today|M The meeting thing?|E The meeting thing|M I'm sorry, love|E It's fine. We fixed it together after|M You two make a good team"),
    T("E Working with Jordan is getting better|M Yeah?|E We finally clicked on the project|M I'm proud of you")] },
  { k: "emparents", v: [T("E My parents called|M How are they?|E Good. The planes are loud as ever|M Living by the airport has its perks|E Cheap flights and no sleep"),
    T("E My dad fixed the fence finally|M After three summers?|E After three summers|M A legend")] },
  { k: "sunday", v: [T("E We're seeing my parents Sunday|M I remember|E Should we bring {m}?|M Your mom will want her|E My dad will want her more|M Then she comes"),
    T("E Sunday at my parents, right?|M Right. Bringing {m}?|E If she's good|M She's always good|E She ate a sock last week|M Mostly good")] },
  { k: "movies", v: [T("E What are your favourite movies?|M 2001. Obviously|E The poster gave it away|M And Spirited Away|E Okay, that's a good answer"),
    T("E Top three movies, go|M 2001, Spirited Away, Before Sunrise|E Romantic|M Says the girl who cried at Before Sunset|E Twice")] },
  { k: "bojack", v: [T("E That BoJack episode last night|M The underwater one?|E No words at all and I was a mess|M Best episode of anything|E Agreed"),
    T("E I'm still thinking about that BoJack episode|M The funeral one?|E One monologue the whole time|M Incredible television|E We need to rewatch it all")] },
  { k: "succession", v: [T("E Kendall at his birthday party|M The tunnel of his whole life|E I can't stop thinking about it|M Greg would have brought the wrong gift|E Greg is the real winner"),
    T("M Tom and Greg are the real love story|E Stop|M Think about it|E Okay, the Hungary episode, maybe|M I rest my case"),
    T("E Who was worse, Logan or the kids?|M The kids were raised by Logan|E So Logan|M So Logan. But Roman, though|E Roman is a menace")] },
  { k: "gravity", v: [T("E Rewatch Gravity Falls with me?|M Grunkle Stan arc again?|E The twin reveal still gets me|M Bill Cipher still scares me|E Fair"),
    T("E I found a Gravity Falls code online|M The cipher at the end credits?|E Want to solve it?|M Obviously")] },
  { k: "botw", v: [T("E I found another shrine|M In the Lost Woods?|E By the volcano|M Did you cook for an hour first?|E I cooked for an hour first"),
    T("M How's Breath of the Wild going?|E I keep climbing things instead of the story|M That's the story|E Then I'm winning")] },
  { k: "plants", v: [T("E Look how pretty my plants look|M The pothos is huge|E It's my baby|M Our baby is right there chewing a toy|E My other baby"),
    T("E The monstera has a new leaf|M Look at it unroll|E I'm so proud|M You're a good plant mom")] },
  { k: "walk", walk: true, v: [T("E Should we walk {m} together?|M She seems tired, maybe later"),
    T("E Want to take {m} out, the two of us?|M She looks sleepy. Maybe later")] } ];
/* when it does happen (half the time): the yes */
export const WALK_YES = [T("E Come on. Look at her face|M Okay, okay. Let's go"), T("E She heard the word walk|M Fine. Get her leash")];

/* the walk (homewalk.js): everyday things between long quiet stretches; and each walk its own deeper talk, never one twice */
export const WALK_SMALL = [T("E Smell the water|M Spring is coming"), T("M Look at {m} go|E She thinks she's leading"),
  T("E That dog was huge|M {m} didn't even notice|E She was busy with a leaf"), T("M I love this street|E Me too"),
  T("E Hold my hand|M Always"), T("M Careful, {m}. Gum|E Every time"), T("E The light is so pretty right now|M It's you|E Corny|M Still true")];
export const WALK_SPOT = { water: [T("E Look at the water|M Every time, it gets me|E Every time"), T("M Remember our first walk here?|E You were so nervous|M I still am")],
  mcgill: [T("E Almost home|M Already?|E We can go round again|M Next time")], home: [T("E Good walk, {m}|M Good girl")] };
export const WALK_DEEP = [
  [T("E Do you think about moving out of here?|M Sometimes. Then I look out the window|E I know|M The Old Port spoiled us"),
   T("M We're in the heart of the city|E The whole city goes by our door|M I'll miss it when we go|E We'll miss it together"),
   T("E Do you love me, baby?|M More than this whole city|E That's a lot of city|M That's the point")],
  [T("M London or New York?|E Don't make me choose|M Choose|E London for the parks. New York for Andrew|M Andrew would say New York"),
   T("E Would you really leave Montreal?|M For the right thing. With you|E Only with you|M Only with you"),
   T("M I want to marry you|E Say it again|M I want to marry you|E Okay. Yes. Obviously")],
  [T("E Work is going to get better for you|M You think?|E You're getting that promotion|M If not, I'll make my own|E The game|M The game"),
   T("M I want you to get the promotion too|E We both will|M Then a bigger place|E With a yard for {m}"),
   T("E What do you think love is?|M Coming home and you're on the couch|E That's it?|M That's everything")],
  [T("E Can I tell you something?|M Anything|E Sometimes I still worry I'm too much|M Too much how?|E My old relationship made me feel that way|M You're exactly enough"),
   T("M I get scared I'll mess this up|E Why?|M The past. Old stuff|E We're not the past|M No. We're not"),
   T("E Thank you for being patient with me|M Thank you for being you|E Do you love me?|M Every single day")],
  [T("M Will we miss the Old Port?|E The cobblestones|M The boats|E The bells|M We'll come back to visit|E We'll come back to visit"),
   T("E What would our wedding look like?|M Small. Here, by the water|E With {m} as flower girl|M She'd eat the flowers"),
   T("M I love you|E I know|M I just wanted to say it out here|E Say it again then|M I love you")] ];

/* (2026-12-13, the owner: "if you bark at mark or emily ... a walk or ... a treat, the treat is in the kitchen") the secret ask (homebark.js, homelife.js).
   No line ever ends on a period: they never do. Miko here may be her name ("Miko come get a treat") or a pet name ({m}) */
export const TREAT = {
  yes: { Mark: ["A treat? Okay okay, monkey", "You barked at me? Treat time, baby iggy", "Fine, one treat, little princess", "Say please. Okay that counts"],
    Emily: ["Oh you want a treat? Okay my baby iggy", "Treat? Say no more, skinny bunny", "Okay okay, one treat, little princess", "Did someone say treat?"] },
  call: ["Miko come get a treat", "Come get your treat, baby iggy", "Who wants a treat? Miko does", "Treat, little princess. Come here", "Miko, look what I have"],
  nudge: ["cmon Miko", "cmon {m}", "It's right here, monkey", "Miko. Treat. Hello?", "Come on skinny bunny, it's your favourite", "cmon baby princess, come here"],
  good: ["Good girl", "Crunchy. Good girl, baby iggy", "There you go, little princess", "Was it good? Yes it was", "That's my girl"],
  none: ["alright Miko no treat", "Okay, no treat then, monkey", "Your loss, baby iggy. I'm keeping it", "alright, maybe later Miko"] };
export const WALK_ASKED = [T("E She wants a walk|M Then we walk. Get your shoes"), T("M Walk, {m}?|E Look at that tail. Let's go"), T("E Did she just ask for a walk?|M She did. Come on")];
export const WALK_DOOR = ["Come on {m}, walk time", "Miko, door. Let's go", "Over here, little princess", "Come here baby iggy, leash"];
export const WALK_CLIP = ["Hold still {m}. There", "Leash on. Ready, little princess?", "Click. Let's go monkey"];
export const WALK_LATE = { Mark: ["It's late, baby iggy. Tomorrow", "Too dark out, monkey. First thing tomorrow"], Emily: ["Not now, little princess. In the morning", "It's so late, skinny bunny. Tomorrow"] };
