// ============================================================================
//  What Mark and Emily say at home after the ending (2026-12-13, the owner: "they LIVE in the flat"): to Miko when she comes to them (X),
//  to each other when one asks the other to do something, and the small talk while they sit together. js/homelife.js plays them.
//  Pet names: baby iggy, monkey, little princess, baby princess, skinny bunny. Plain, kind, no two the same back to back.
// ============================================================================
export const TO_MIKO = {
  Mark: [
    "Hi monkey. I love you.", "There she is. My little princess.", "I love you, baby iggy. Yes I do.", "Who's the best girl in the whole flat? You are.",
    "Come here, skinny bunny. Give me those ears.", "You know I love you more than pizza, right?", "Baby princess, you got fur on my shirt. I don't care.",
    "Hey monkey. Good adventure today?", "I love you so much it's a little silly.", "Look at that face. Little princess face.",
    "You're my favourite. Don't tell Emily.", "Baby iggy, you smell like outside. Where did you go?", "I love you, skinny bunny. Always.",
    "Those legs. How are you even real?", "Who's a little monkey? You're a little monkey.", "Thank you for waiting for us. I love you.",
    "You're the softest thing in Montreal.", "Baby princess, want a treat? Our secret.", "I love you to the moon and back, little one.",
    "Hey, hey, hey. My girl.", "You make this place a home, baby iggy.", "Skinny bunny, stop looking at me like that. Okay, fine. Pets.",
    "I love you. I love you. I love you.", "My little princess. Mwah.", "You're shaking. Cold? Come here, monkey.",
    "The fish say hi, baby iggy.", "Best day ever, because you're in it.", "Baby princess, you're the boss of this house.",
    "I love your little nose.", "Who's my good girl? Miko is.", "Want to sit with me, monkey? Come on up.", "I love you more every single day.",
    "Skinny bunny. Tiny legs. Big heart.", "You were so brave out there. I love you.", "You live in my heart, baby iggy.",
    "Hi baby. Hi. Hi. I love you.", "If you were any cuter I'd have to call someone.", "Little princess, you have the zoomies again.",
    "Sleepy monkey. Big yawn.", "I'd follow you anywhere, you know that?", "Thanks for being ours, baby iggy.",
    "Hey skinny bunny. Hungry? Of course you are.", "I love you, little princess. Now and always.", "You're my whole world, monkey.",
    "Baby princess, those ears are pure velvet.", "Good girl. So good. I love you."],
  Emily: [
    "Hi baby iggy. I love you so much.", "Come here, my little princess.", "There's my skinny bunny.", "Monkey, you're the cutest girl alive.",
    "I love you, I love you, I love you.", "Baby princess, look at those eyes.", "Who's my sweet girl? You are.", "Did you miss me? I missed you.",
    "You're so soft. Like a little cloud.", "I love you more than coffee. Don't tell anyone.", "My heart, right here on four legs.",
    "Baby iggy, your ear is inside out again.", "Little princess, you deserve a crown.", "Skinny bunny, eat something. Please.",
    "Hi monkey. Hi hi hi.", "You know you're loved, right? So loved.", "I love you to pieces, baby princess.", "Who's a good girl? The best girl.",
    "Cuddle later, baby iggy?", "You're my favourite part of every day.", "Look at that little face. I can't.", "I love you, my little monkey.",
    "Being good? You're always good.", "You make everything better, little princess.", "Kisses for the skinny bunny. Mwah.", "Sweet girl. You're home.",
    "I love you even when you steal my spot.", "Baby princess, you're glowing tonight.", "Thank you for finding us, baby iggy.",
    "You're my little shadow. I love it.", "I love you bigger than the whole sky.", "Monkey, your paws are cold. Come here.", "Oh, those eyes. Fine, you win.",
    "You're perfect. Did you know that?", "Little princess, tell me about your day.", "I love you, skinny bunny. So much.", "Who's my baby? You're my baby.",
    "Stay close tonight, okay? I love you.", "Mark and I love you so much, baby iggy.", "You're the sweetest little monkey there is.",
    "Hi my love. Hi my little love.", "Baby princess, you're so pretty it's unfair.", "I love you more than yesterday.", "Come snuggle, skinny bunny.",
    "Forever my little girl.", "Good morning, monkey. Or good night. I love you either way."] };

/* one asks, the other answers: [ask, answer] pairs, either of them asking */
export const ASK = {
  tea: [["Hey baby, want me to make us tea?", "Yes please."], ["Tea, love?", "Yes please. You're the best."], ["I'm making tea. Want one?", "Always."]],
  cookies: [["Want to bake cookies with me?", "Always. Chocolate chip?"], ["Cookies?", "Cookies."], ["Should we bake something?", "Yes. Cookies."]],
  smoke: [["Balcony break?", "Let's go."], ["Want to smoke on the balcony?", "Yes. I need that."], ["Little joint outside?", "You read my mind."]],
  cuddle: [["Come cuddle with me.", "I thought you'd never ask."], ["Couch. You. Me. Now.", "Coming."], ["I need a hug.", "Come here."]],
  wine: [["Glass of wine?", "Make it a big one."], ["Wine?", "Yes please, love."], ["Should we open the red?", "Yes. Good idea."]],
  games: [["Want to play a game?", "You're going down."], ["Rematch?", "You'll lose again."], ["Video games?", "Yes. Loser does the dishes."]],
  dinner: [["Dinner time, babe?", "Yes. I'm starving."], ["Should we eat?", "Please. I'm so hungry."], ["Want to eat together?", "Of course."]],
  dance: [["Dance with me?", "Right here? Okay."], ["Come dance.", "Only with you."], ["This song. Dance with me.", "Yes."]],
  nap: [["Nap with me?", "Five minutes. Maybe ten."], ["Bed for a bit?", "Yes please."], ["I'm so sleepy. Lie down with me?", "Coming."]] };

/* small talk while they sit together: threads, each a real back-and-forth ([who, line] with M or E) */
const T = s => s.split("|").map(x => [x[0] === "M" ? "Mark" : "Emily", x.slice(2)]);
export const CHAT = {
  tv: [T("E Is this the one with the boat?|M No, that one is next week.|E I love this part.|M Me too."),
    T("M Want me to pause it?|E No, keep going.|M Okay. Love you.|E Love you more."),
    T("E Your feet are freezing.|M Sorry. Warm them up?|E Fine. Only because I love you."),
    T("M Remember the first time we watched this?|E You fell asleep.|M I was resting my eyes.|E Sure you were."),
    T("E He's so dumb. I love him.|M Me or him?|E Both."),
    T("E Pizza tomorrow?|M Yes. The good place.|E The one on Notre-Dame?|M That's the one."),
    T("M Miko is snoring.|E She's so cute when she snores.|M Like you.|E I don't snore.|M Sure."),
    T("E Happy anniversary, baby.|M Happy anniversary. Best years of my life.|E Mine too."),
    T("M Want a blanket?|E Yes please.|M Here.|E Thank you, love."),
    T("E I had the weirdest dream.|M Tell me.|E Miko could talk.|M What did she say?|E More treats."),
    T("M I love you, you know.|E I know. I love you too."),
    T("E Did you call your mom back?|M Tomorrow. Promise.|E Tell her I said hi."),
    T("M Cabin this summer?|E With Miko?|M Obviously with Miko.|E Then yes."),
    T("E This show is so good.|M Told you.|E You did. I hate that.|M You love me.|E I do."),
    T("M Are you cold?|E A little.|M Come closer.|E Better."),
    T("E What should we name our next plant?|M Gerald.|E No.|M Gerald two.")],
  tea: [T("M Is it too hot?|E Perfect.|M Like you.|E Stop it."), T("E You always make it right.|M Two minutes, a little honey.|E My favourite."),
    T("M This is the good tea.|E The one from your sister?|M That one.|E Remind me to thank her.")],
  cookies: [T("E Did you preheat the oven?|M Uh. Yes.|E Mark.|M Doing it now."), T("M How many chips is too many?|E There's no such thing.|M Correct answer."),
    T("E Don't eat the dough.|M I'm not.|E You are.|M A little."), T("M They smell amazing.|E Five more minutes.|M Longest five minutes ever.")],
  smoke: [T("M Look at the city.|E It never stops.|M I love it here.|E I love you here."), T("E The stars are out.|M Some of them.|E Enough for me."),
    T("M Remember our first one?|E On the mountain.|M You coughed for an hour.|E You did too."), T("E Pass it back.|M Bossy.|E You love it.|M I do.")],
  cuddle: [T("E You're so warm.|M Human heater.|E My human heater."), T("M I could stay like this forever.|E Then stay.|M Okay."),
    T("E I love you so much.|M I love you more.|E Impossible.|M Possible."), T("M Your hair smells nice.|E New shampoo.|M Keep it.")],
  wine: [T("E Cheers, love.|M Cheers. To us.|E To us."), T("M This one is nice.|E A little sweet.|M Like you.|E Okay, that one was cheesy."),
    T("E Remember Portugal?|M That little wine bar.|E We should go back.|M Next year.")],
  games: [T("M No no no no.|E Yes. Got you.|M Rematch.|E Anytime."), T("E Cover me.|M I'm trying.|E Try harder.|M I love you.|E Not now, cover me."),
    T("M How are you this good?|E Practice. And talent."), T("E We make a good team.|M The best team.")],
  dinner: [T("M This is so good.|E Your recipe.|M Then I'm a genius.|E Eat, genius."), T("E How was your day?|M Better now.|E Mine too."),
    T("M Pass the salt?|E Here.|M Thanks, love."), T("E We should cook together more.|M Every night.|E Deal.")],
  dance: [T("E You're stepping on my feet.|M Part of the dance.|E Sure it is."), T("M I love this song.|E Our song.|M Our song."),
    T("E Spin me.|M Like this?|E Perfect.")],
  nap: [T("E Just five minutes.|M Mm.|E Ten.|M Mm hm."), T("M Night, love.|E It's the afternoon.|M Night anyway.")] };
