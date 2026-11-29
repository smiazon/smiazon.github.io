// What people say to Miko: plain, everyday talk from real people, tied to the exact spot where it happens.
// Short lines with a little weight to them. All original. The nearest spot within its radius speaks.
import {geo,LANDMARKS} from './world.js';

const SPOTS=[
  {lm:/Grande Roue/,ll:[45.5082,-73.5492],r:70,lines:[
    "My daughter's at Osheaga across the water. She just texted me a heart. Then you walked by. Good night.",
    "I rode that wheel on my first date. We're divorced now, but I still love that wheel.",
    "If you stop talking you can hear the festival from here. Try it. See? Life's good.",
    "I've lived here my whole life and never once rode it. Maybe tonight's the night."]},
  {lm:/Horloge/,ll:[45.5122,-73.5449],r:60,lines:[
    "My grandfather worked these docks. He would've loved you. He loved anything that didn't complain.",
    "I come out here when I need to remember the river just keeps going. You're a good reminder too.",
    "Everybody's always rushing. Then a dog walks by and we all just stop for a second. I love that.",
    "I climbed that tower when I was nine and thought I could see the whole world. Still kind of feels that way here."]},
  {ll:[45.5109,-73.5462],r:45,lines:[
    "They put sand here so we'd feel like we're on vacation. Honestly, it works.",
    "It's ten at night and I'm sitting on a beach in the middle of the city. Life's funny.",
    "I came here to think about my problems. Forgot them the second I sat down."]},
  {ll:[45.5118,-73.5440],r:55,lines:[
    "Saturdays they do fireworks over that bridge. I always say I'll go. This year I'm actually going.",
    "I cross that bridge every day for work and never really look at it. Tonight I looked.",
    "My dad used to say the bridge lights were just for me. I believed him till I was twelve."]},
  {ll:[45.5084,-73.5487],r:55,lines:[
    "I learned to skate on that basin when I was six. Fell like a hundred times. Still here.",
    "My mom used to bring me here for the pedal boats. I should call her.",
    "Every winter this turns into a rink and every winter I say I'll learn. Maybe next year."]},
  {ll:[45.5067,-73.5497],r:50,lines:[
    "People pay good money to see something amazing in that tent. You just walked past. Same feeling.",
    "I auditioned for the Cirque once. Didn't get in. Best thing that ever happened to me.",
    "My kid saw the show yesterday and now he's doing cartwheels everywhere. Even in the kitchen."]},
  {lm:/Bonsecours Market/,ll:[45.5087,-73.5518],r:55,lines:[
    "My first apartment was right above that market. Tiny place. Best year of my life.",
    "I buy maple candy in there every time and never eat it. I just like having it around.",
    "Everybody walks past this building. Nobody looks up at the dome. Look up sometime, it's worth it."]},
  {ll:[45.5096,-73.5509],r:40,lines:[
    "Sailors used to pray in there to make it home. I just made it home from a twelve hour shift. Close enough.",
    "I light a candle in there every year for my dad. He would've stopped to pet you. Every single time.",
    "Hang on, let me look at you for a sec. Okay. Day fixed."]},
  {ll:[45.5081,-73.5531],r:40,lines:[
    "I've walked past that column a thousand times. Tonight's the first time I looked up.",
    "That painter's been here every summer for twenty years. Some people just know where they belong.",
    "My grandpa used to meet his friends under that column. Every Friday. Fifty years."]},
  {lm:/^Place Jacques-Cartier$/,ll:[45.5075,-73.5534],r:55,lines:[
    "I had my first kiss on this square. It was terrible. I think about it all the time.",
    "The flower lady gave me a rose for free once because I looked sad. People are good, you know?",
    "You don't need a reason to come down here. You just come and something good happens.",
    "I'm a tourist and I've been on this square three nights in a row. I don't want to leave.",
    "That caricature guy drew me last year. Made my nose huge. Still on my fridge."]},
  {ll:[45.5087,-73.5541],r:40,lines:[
    "My parents got married at city hall. Forty years later they still hold hands at the grocery store.",
    "I paid a parking ticket in there this morning. Day's turning around though.",
    "My grandparents watched the Expo parade from these steps in '67. They talked about it until the very end."]},
  {ll:[45.5101,-73.5552],r:55,lines:[
    "I eat lunch on this grass every day. Nobody here knows my name and I love that.",
    "They project old stories on that wall at night. Makes you realize everybody was just doing their best.",
    "My son ran across this whole lawn just to see a pigeon. Didn't catch it. Happiest kid alive."]},
  {ll:[45.5085,-73.5527],r:35,lines:[
    "There's a little garden back there almost nobody knows about. I go when my head gets too loud.",
    "Somebody planted apple trees back there three hundred years ago. I ate one last fall. Wild, right?"]},
  {ll:[45.5069,-73.5522],r:50,lines:[
    "My shop's been on this street eleven years. Some days I sell nothing. Days like this I don't care.",
    "They leave these lights up all year. Somebody decided the street deserved it. I agree.",
    "I proposed right here. She said yes, then I tripped on the cobblestones. She still says yes every day.",
    "I walk this street every night after work. Takes me twice as long. Worth it."]},
  {ll:[45.5047,-73.5560],r:45,lines:[
    "The croissant line here is ridiculous. I wait every Sunday anyway. Honestly the waiting is the good part.",
    "I moved here alone two years ago. This street was the first place that felt like mine.",
    "I came out for bread and now I'm petting a dog. This is why I live here."]},
  {ll:[45.5022,-73.5591],r:40,lines:[
    "I work in that old bank. The ceilings are so high, my problems feel tiny in there.",
    "Every coffee in that place costs six bucks. I go anyway. I like being around people who are trying."]},
  {lm:/Notre-Dame Basilica/,ll:[45.5045,-73.5566],r:60,lines:[
    "My grandmother lit a candle in there for every one of us. I think it worked.",
    "I'm not religious but I go sit in there sometimes. It's the quiet. You've got that same quiet.",
    "Tourists all stare at the ceiling. I like watching them stare. Everybody finds something in there.",
    "I sing in the choir in there on Sundays. Nobody hears me in the back. I don't care. I just like singing."]},
  {ll:[45.5051,-73.5578],r:35,lines:[
    "I've worked on this street fifteen years. The best part of my day is usually a dog.",
    "Got some news today I've been waiting on for a year. It was good. You're the first one I told."]},
  {lm:/Pointe-à-Callière/,ll:[45.5027,-73.5544],r:50,lines:[
    "This is where the whole city started. A few people and a river. Makes everything feel possible.",
    "They found stuff buried here older than the city. Makes you feel small in a nice way.",
    "I bring everyone who visits me right to this spot. Then I tell them, okay, now you've seen it."]},
  {ll:[45.5012,-73.5559],r:45,lines:[
    "My kid's wanted to be a firefighter since we visited that old station. Seven years old and already sure.",
    "I call my sister from this square every Sunday. Ten years. Never missed one.",
    "I wasn't going to come out tonight. Really glad I did."]},
  {ll:[45.5034,-73.5557],r:30,lines:[
    "My dad took me to Gibbys when I graduated. I'm taking my son next month.",
    "We're celebrating forty years in there tonight. She's in the washroom. Don't tell her I'm out here petting dogs."]},
  {lm:/Science Centre/,ll:[45.5055,-73.5507],r:55,lines:[
    "Brought my class here today. One kid asked if dogs dream. I said yes. I hope I'm right.",
    "Thirty kids, one bus, nobody lost. I'm basically a hero today.",
    "I came here as a kid and decided to be a scientist. I'm an accountant now. Still love it here."]},
  {ll:[45.5048,-73.5499],r:55,lines:[
    "I watch the cruise ships leave and imagine where everyone's going. Then I go home and that's nice too.",
    "Forty years in this city and I've never been on a ship. Never needed one. Look at this place.",
    "My wife and I met on a ship that docked right there. Thirty years ago this week."]},
  {ll:[45.5030,-73.5470],r:60,lines:[
    "My aunt lives in one of those boxes over there. She waves at the ships every night.",
    "I grew up looking at Habitat and thinking anything's possible. Still think that, mostly."]},
  {ll:[45.4996,-73.5521],r:45,lines:[
    "I got my wife a day on that spa boat. She cried. Best money I ever spent.",
    "I've walked past that boat for years thinking one day I'll go. Today might be one day."]},
  {ll:[45.4985,-73.5535],r:55,lines:[
    "I bike the canal every morning before work. It's the only hour that's just mine.",
    "The water goes up and down in those locks so the boats can keep going. Pretty good advice, actually.",
    "My grandfather opened and closed these locks for thirty years. I come say hi to them sometimes."]},
  {lm:/Silo/,ll:[45.4998,-73.5511],r:80,lines:[
    "Everybody wants to tear that silo down or turn it into condos. I hope they just leave it alone.",
    "My grandfather loaded grain at that silo. I wish he could see how quiet it is now.",
    "It's ugly and I love it. Some things don't have to be pretty to be yours."]},
  {lm:/Five Roses/,ll:[45.4920,-73.5507],r:90,lines:[
    "When I see that sign from the highway I know I'm home. Thirty years of that feeling.",
    "The sign went dark once and people actually got upset. We care about the little things here. Good.",
    "My mom baked with that flour every Sunday. I can still smell it when I see the sign."]},
  {ll:[45.4970,-73.5505],r:50,lines:[
    "Best view of the whole city is right here and nobody ever comes. Don't tell anyone.",
    "I come out here to think. Usually I end up not thinking about anything. That's the point."]},
  {ll:[45.4985,-73.5570],r:60,lines:[
    "I make video games in that old factory. Twelve hours on a screen. Then I see you and I remember what's real.",
    "Just shipped a game after four years. Nobody at home understands. You get it though."]},
  {ll:[45.4983,-73.5564],r:35,lines:[
    "I've been painting twenty years and sold maybe ten pieces. Still wake up excited. That's the whole trick.",
    "Opening night in there and I'm out here with you. Correct choice."]},
  {ll:[45.4955,-73.5590],r:70,lines:[
    "This neighbourhood used to be Irish families squeezed into tiny houses. They made it work. We always make it work.",
    "Just signed the lease on my first place. It's small. It's mine. I'm so happy I could cry."]},
  {ll:[45.5010,-73.5560],r:45,lines:[
    "First warm night of the year and everybody's outside. You can feel the whole city breathe out.",
    "I'm meeting a friend I haven't seen since high school. I'm nervous. You just helped a lot.",
    "My table's waiting but honestly this is better."]},
  {ll:[45.5019,-73.5626],r:40,lines:[
    "Paris gave us that metro entrance. I love that cities give each other gifts.",
    "I take the metro here every morning. Same time, same seat. Tonight I'm late on purpose."]},
  {ll:[45.5040,-73.5610],r:50,lines:[
    "That fountain catches fire every half hour. My son thinks I control it. I'm not telling him yet.",
    "Just finished a conference in there. Three days of talking. You're the best conversation I've had."]},
  {ll:[45.5062,-73.5503],r:45,lines:[
    "I used to come here alone after my breakup. Now I come because I want to. Big difference.",
    "There's a maze in that old hangar. I got lost in it with my nephew. He thought I did it on purpose."]},
  {ll:[45.5052,-73.5515],r:45,lines:[
    "I bike past here every night. Tonight I actually stopped. Good choice.",
    "I run this path every day. Not fast. Doesn't matter. I just keep showing up."]},
  {ll:[45.5070,-73.5533],r:30,lines:[
    "Those bronze ladies on the bench are gossiping about us. Let them. We look great.",
    "My best friend and I sit next to those statues every summer and pretend we're them. Forty years old, both of us."]},
  {ll:[45.5100,-73.5480],r:55,lines:[
    "My neighbour sailed here from Maine just to eat poutine. People are wonderful.",
    "I fix boats in this marina. Mostly I just listen to the ropes clinking. Best job in the world."]},
  {ll:[45.5091,-73.5512],r:40,lines:[
    "My mother used to say that statue watches over the sailors. I like thinking someone's watching over all of us.",
    "I don't know who needs to hear this, but you're going to be fine. The dog says so."]},
  {ll:[45.5078,-73.5537],r:20,lines:[
    "Rue Saint-Amable is just artists selling little paintings out of a tiny alley. I bought one my first week here. Still my favourite thing I own.",
    "That guy paints the same street every day. Says it's never the same street twice.",
    "I can't afford any of these paintings. I just come to look. Nobody's ever told me to leave."]},
  {ll:[45.5093,-73.5510],r:22,lines:[
    "That stone house on the corner is one of the oldest in the city. People lived whole lives in there. Kind of beautiful.",
    "I always touch the wall of that old house when I walk by. For luck. So far so good."]},
  {ll:[45.5097,-73.5517],r:22,lines:[
    "Rue Bonsecours is so quiet at night you can hear your own footsteps. I come here to slow down.",
    "My grandmother grew up on this street. She said everybody knew everybody. I'm trying to get it back to that."]},
  {ll:[45.5068,-73.5555],r:30,lines:[
    "Rue Notre-Dame at night is my favourite walk. No reason. It just feels like home.",
    "I passed the bar exam in that courthouse a long time ago. Best day of my life until my kids were born."]},
  {ll:[45.5040,-73.5555],r:25,lines:[
    "I sit on these steps behind the basilica on my lunch break. Fifteen minutes of nothing. Changes my whole day.",
    "My daughter got baptized in there. She's in university now. Time is so weird."]},
  {ll:[45.5074,-73.5545],r:22,lines:[
    "Rue Saint-Vincent is like a hundred steps long. I walk it slowly on purpose.",
    "Every time I come down this little street I feel like I'm in a movie. Today you're the main character."]},
  {ll:[45.5066,-73.5549],r:22,lines:[
    "The Auberge Saint-Gabriel has been serving people since 1754. Imagine all the birthdays in there.",
    "We had our wedding dinner at the old inn on this street. Twelve years. Still my favourite night out."]},
  {ll:[45.5091,-73.5547],r:22,lines:[
    "I sit by this little fountain every morning before work. Ten minutes. It's my whole meditation.",
    "My son threw a coin in that fountain and wished for a dog. I'm telling him I found one."]},
  {ll:[45.5035,-73.5575],r:25,lines:[
    "I just saw a play at the Centaur. Cried twice. Feels good to feel things.",
    "My sister acts at the theatre on this street. Small roles. She's still the best one up there."]},
  {ll:[45.5025,-73.5577],r:25,lines:[
    "I've been looking for a job for months. Got a call back today from an office on this street. Fingers crossed.",
    "I park on Rue Saint-Pierre every day and it's always a fight. Worth it for this walk."]},
  {ll:[45.5032,-73.5540],r:20,lines:[
    "Place Royale is the oldest square in the city. People have been standing right here talking for three hundred years.",
    "I always eat my sandwich on this little square. Nobody knows about it. Well, now you do."]},
  {ll:[45.5015,-73.5550],r:25,lines:[
    "They signed a peace treaty with forty nations on this spot in 1701. I'm trying to make peace with my brother. Small steps.",
    "This little park is named after peace. Feels right tonight."]},
  {ll:[45.5003,-73.5557],r:30,lines:[
    "I watch the sunset from this end of de la Commune every night I can. Never gets old.",
    "My first date with my husband was right here. We split a poutine and he spilled it. I knew then."]},
  {ll:[45.5072,-73.5528],r:22,lines:[
    "I work the front desk at the hotel on this corner. Best part of the job is telling people where to eat.",
    "We're on our honeymoon. Twelve hours in this city and I already want to move here."]},
  {ll:[45.5072,-73.5485],r:40,lines:[
    "The food trucks on this quay save my life every summer. Tonight it's tacos. Tomorrow, who knows.",
    "I sold my first crêpe from that truck four years ago. Now I have three trucks. Don't let anyone tell you no."]},
  {ll:[45.5095,-73.5470],r:45,lines:[
    "This little island in the basin is my secret spot. I read here every Sunday.",
    "My kids run around this park like it's the biggest thing in the world. To them it is."]},
  {ll:[45.5005,-73.5540],r:35,lines:[
    "There's a garden by the locks nobody notices. I come pick the lavender sometimes. Don't tell.",
    "I proposed in this little park by the canal. She said she'd think about it. Then she said yes. Took her four minutes."]},
  {ll:[45.4945,-73.5530],r:45,lines:[
    "The Peel basin used to be full of ships. Now it's just quiet and the geese. I like the geese.",
    "I walk my mom here every Sunday. She's slower now. So am I. It's nice."]},
  {ll:[45.4958,-73.5555],r:35,lines:[
    "I danced till four in the morning at New City Gas when I was twenty. My knees remember. I don't regret it.",
    "That building used to make gas for the city. Now people dance in it. I love when things get a second life."]},
  {ll:[45.4970,-73.5585],r:35,lines:[
    "Rue Ottawa was all warehouses when I moved here. Now it's coffee shops. I miss the old smell a little.",
    "I opened my little studio on this street last month. Every morning I can't believe it's mine."]},
  {ll:[45.4985,-73.5600],r:35,lines:[
    "I live on Rue Prince. Tiny street, huge neighbours. Everyone says hi. That's rare now.",
    "My apartment's right up there. I see this corner every morning. Today it finally gave me something."]},
  {ll:[45.4975,-73.5610],r:35,lines:[
    "I can see Rue King from my balcony. Every night the same view. Every night I still look.",
    "Moved here from Lyon last year for a job. Was so lonely at first. Tonight I feel like I live here."]},
  {ll:[45.5017,-73.5615],r:30,lines:[
    "There's a real piece of the Berlin Wall inside that building. Walls come down. I think about that a lot.",
    "I work in the trade centre. There's a fountain in the atrium I throw a coin in every Friday. Wishes are cheap and worth it."]},
  {ll:[45.5025,-73.5600],r:30,lines:[
    "Upper McGill is all banks and suits during the day. At night it's just us. I prefer night.",
    "I just got promoted. Called my dad first. He cried. I'm still shaking."]},
  {ll:[45.5018,-73.5605],r:30,lines:[
    "My great grandfather worked as a teller in one of these old banks. He'd be happy I'm doing alright.",
    "These buildings were made to look important. You look important without trying."]},
  {ll:[45.5083,-73.5508],r:35,lines:[
    "I ride this stretch of de la Commune every evening with the river on my right. Best part of my day, easy.",
    "My grandma sold vegetables on this street in the sixties. She said people always smiled more by the water."]},
  {ll:[45.5112,-73.5480],r:40,lines:[
    "I jog to the clock tower and back every night. Not fast. I just like finishing something.",
    "Every summer I bring my kids to this pier for ice cream. They're teenagers now and they still come. Don't jinx it."]},
  {ll:[45.5000,-73.5490],r:40,lines:[
    "The water's so still back here by the old silo. I come here when the city's too loud.",
    "I take pictures of this basin every season. Four years. Not one picture is the same."]},
  {ll:[45.5060,-73.5535],r:25,lines:[
    "I've been selling hot dogs on this corner for eighteen years. I know everybody. Now I know you.",
    "This corner smells like maple taffy in the winter. I swear I can smell it right now."]},
  {ll:[45.4995,-73.5575],r:30,lines:[
    "This end of Saint-Paul is where Old Montréal meets the new stuff. I like being right in between.",
    "Just found out I'm having a baby. You're the first one I've told. Well, the first dog."]},
  {ll:[45.5048,-73.5545],r:22,lines:[
    "Rue Saint-Dizier has the best little restaurant nobody knows about. I'm not telling you which one.",
    "I lost my keys on this street once and a stranger ran three blocks to give them back. That's this city."]},
  {ll:[45.5065,-73.5562],r:30,lines:[
    "My first case was in that old courthouse. I lost. Learned more that day than in three years of school.",
    "I wait for the bus right here every day. Today the bus can take its time."]},
  {ll:[45.5055,-73.5540],r:25,lines:[
    "My mother sold flowers on this street for forty years. I still buy one every Friday for her.",
    "Every time I come to Old Montréal I take a different street. Tonight it's this one. Good pick."]},
  {ll:[45.4990,-73.5545],r:35,lines:[
    "I fish off the edge of the canal sometimes. Never catch anything. That's not why I come.",
    "My dad taught me to ride a bike on this path. He held the seat way longer than he said he would."]},

  // ---- history, told the way locals tell it: on the spot where it happened ----
  {lm:/Pointe-à-Callière/,ll:[45.5027,-73.5544],r:45,lines:[
    "Maisonneuve landed right here in May 1642. Forty people and a lot of nerve. That's the whole city's beginning.",
    "That first Christmas the river flooded almost to the fort. Maisonneuve promised a cross on the mountain if it stopped. It stopped. The cross is still up there.",
    "They dug under this museum and found the city's first cemetery. I think about that every time I walk over it.",
    "The old customs house is right behind me. Every ship coming in used to stop and pay up right here."]},
  {lm:/Monument à Maisonneuve/,ll:[45.5047,-73.5574],r:35,lines:[
    "See the woman on the statue? Jeanne Mance. She opened the first hospital here in 1645. People always forget her name.",
    "That statue went up in 1895. My grandmother said the whole square was packed shoulder to shoulder that day."]},
  {lm:/Notre-Dame Basilica/,ll:[45.5045,-73.5562],r:40,lines:[
    "The guy who designed this church was an Irish Protestant. Fell so in love with the place he converted. He's buried in the crypt.",
    "Céline Dion got married in there in 1994. My aunt waited outside six hours just to see the car.",
    "Pavarotti sang a Christmas concert in there in '78. My dad still says he's never heard a quieter crowd."]},
  {ll:[45.5042,-73.5568],r:25,lines:[
    "That seminary next to the basilica is from 1687. Oldest building in the city. The clock on it has been ticking since 1701.",
    "The priests who owned this whole island lived right there. The entire island, imagine that."]},
  {ll:[45.5052,-73.5578],r:28,lines:[
    "That red building was Montréal's first skyscraper. 1888. Eight floors. People came just to ride the elevator.",
    "The bank across the square is the oldest bank in the country. 1817. My first account was there, twelve dollars."]},
  {ll:[45.5021,-73.5588],r:30,lines:[
    "When they built the Royal Bank tower in 1928 it was the tallest in the whole British Empire. Go see the ceiling inside sometime.",
    "Rue Saint-Jacques used to be Canada's Wall Street. Now it's mostly me walking my thoughts at night."]},
  {ll:[45.5011,-73.5556],r:38,lines:[
    "Parliament used to sit right here, in an old market building. In 1849 a mob set it on fire. Burned the whole library.",
    "Montréal was the capital of Canada for five years. Then the fire. Then they moved it. Funny how one night changes everything."]},
  {ll:[45.5003,-73.5560],r:28,lines:[
    "Those stone walls are what's left of the Grey Nuns hospital. Marguerite d'Youville took in anybody nobody else wanted.",
    "My mom was a nurse forty years. Every time we passed these ruins she'd touch the wall. Now I do it."]},
  {ll:[45.5079,-73.5530],r:28,lines:[
    "Nelson's Column is from 1809. It's older than the one in London. Montrealers love telling the English that.",
    "That column has been standing there through every war, every fire and every party. Kind of like my grandmother."]},
  {ll:[45.5087,-73.5538],r:30,lines:[
    "In 1967 de Gaulle stood on that balcony and said four words that people still argue about at dinner.",
    "My parents were in the crowd for de Gaulle. They didn't agree on anything after, but they still talk about that day."]},
  {lm:/Ramezay/,ll:[45.5083,-73.5525],r:30,lines:[
    "Benjamin Franklin stayed in that house in 1776. Came to talk us into joining the Americans. We said no thanks.",
    "Franklin brought a printer with him who stayed behind and started the Gazette. Oldest paper in the country. Still delivered on my street.",
    "The governor lived in there back in 1705. Same stone walls. Way better garden now."]},
  {ll:[45.5098,-73.5543],r:35,lines:[
    "Those low stones in the grass are the old city walls. Montréal was a fort back then. They tore them down around 1810.",
    "Soldiers used to march on this field. Now kids play frisbee. That's progress if you ask me."]},
  {ll:[45.5077,-73.5524],r:22,lines:[
    "Charles Dickens stayed in a hotel on this block in 1842. He even acted in a play down the street. Can you imagine.",
    "Rue Saint-Paul is the oldest street in the city. People have been walking this exact line since the 1600s."]},
  {ll:[45.5041,-73.5548],r:25,lines:[
    "In 1734 a fire burned half of Rue Saint-Paul. They blamed a young enslaved woman named Marie-Joseph Angélique. There's a memorial for her now. Read it sometime.",
    "After the big fire in 1721 they made everybody build in stone. That's why these walls are still standing."]},
  {lm:/Bonsecours Market/,ll:[45.5087,-73.5518],r:50,lines:[
    "This market was city hall for twenty-five years. Parliament even met in here after the fire. Now they sell scarves.",
    "When that dome was finished in 1847 it was the first thing sailors saw coming up the river."]},
  {ll:[45.5106,-73.5512],r:25,lines:[
    "George-Étienne Cartier lived in that house. One of the guys who signed Canada into being. He had neighbours too, you know.",
    "Old houses like these were built to last through winters nobody today could handle. I complain about my heating bill."]},
  {lm:/Horloge/,ll:[45.5122,-73.5449],r:60,lines:[
    "The clock tower is a memorial for sailors lost in the First World War. Every time it rings I say a little thanks.",
    "In 1809 John Molson launched the first steamboat on the river right near here. Same guy as the beer. Busy man."]},
  {ll:[45.5060,-73.5500],r:45,lines:[
    "In 1847 thousands of Irish families got off boats right on these docks, sick and starving. My great great grandmother was one of them.",
    "Before the bridges people crossed to the south shore on the ice every winter. They put little trees on it to mark the way."]},
  {ll:[45.5040,-73.5520],r:45,lines:[
    "In the spring flood of 1886 people rowed boats down these streets. My great grandfather has a picture of it on his wall.",
    "The '98 ice storm, the whole city went dark. We all came down here with candles. Strangers sharing soup. Best and worst week."]},
  {lm:/John Young/,ll:[45.5000,-73.5545],r:30,lines:[
    "John Young basically built this port. Dredged the river so the big ships could come right up. That's him up there.",
    "My grandpa unloaded grain on these quays for thirty years. He said the river was the real boss."]},
  {lm:/Gibbys/,ll:[45.5009,-73.5555],r:25,lines:[
    "Gibbys is in old buildings from the 1820s. I had my engagement dinner there. I still remember what she ordered.",
    "My dad took my mom to Gibbys in '74. Took me there when I graduated. I'll take my kid there someday."]},
  {lm:/Silo/,ll:[45.4985,-73.5500],r:70,lines:[
    "Silo 5 held grain from all over the prairies. It closed in 1994. My uncle worked the last shift and took a bolt home.",
    "They started building that silo in 1903 and kept adding to it for fifty years. Like my house."]},
  {lm:/Five Roses/,ll:[45.4920,-73.5507],r:80,lines:[
    "That sign went up in 1948. It used to say Flour at the end too. They took the word off in the seventies.",
    "Every time I come home on the highway and see that sign I know I'm home. Thirty years now."]},
  {ll:[45.4990,-73.5545],r:40,lines:[
    "The Lachine Canal opened in 1825 so boats could get around the rapids. Closed in 1970. Now it's all bikes and picnics.",
    "The Victoria Bridge down there was the longest bridge in the world in 1859. Nobody believes me when I say that."]},
  {lm:/Queen Victoria/,ll:[45.5017,-73.5612],r:35,lines:[
    "That metro entrance is a real one from Paris. Paris gave it to us in 1966. Only one like it outside France.",
    "Queen Victoria's been standing in this square since 1872. Same face. Every season. Respect."]},
  {lm:/Biosphère/,ll:[45.5141,-73.5317],r:90,lines:[
    "That dome was the American pavilion at Expo 67. In '76 a fire burned the whole skin off in like fifteen minutes.",
    "My parents met at Expo 67 in the summer. My mom says the whole world came to Montréal that year. And so did my dad."]},
  // ---- more places: history and everyday life, street by street ----
  {lm:/Monument à Maisonneuve/,ll:[45.5047,-73.5575],r:30,lines:[
    "See the soldier at the corner of the statue? That's Lambert Closse with his dog Pilote. She used to sniff out danger around the fort. A dog on a monument, buddy.",
    "Legend says Maisonneuve fought a battle on this exact square in 1644. Now the only fight here is over parking.",
    "Louis-Philippe Hébert sculpted all of this. My art teacher made us draw every figure. I still can't draw hands.",
    "I asked my girlfriend to move in with me right beside that bronze dog. Figured it was a lucky spot. It was."]},
  {lm:/Notre-Dame Basilica/,ll:[45.5044,-73.5563],r:35,lines:[
    "The two towers have names. Persévérance and Tempérance. I've got the first one figured out. Still working on the second.",
    "There's a giant bell up in the west tower they call Jean-Baptiste. When it rings you feel it in your chest.",
    "The organ in there was built by Casavant, a Québec company. Thousands of pipes. My uncle tunes organs and he still gets nervous in there.",
    "The chapel at the back burned in 1978. Somebody set the fire. They rebuilt it with a huge bronze wall behind the altar.",
    "Just got out of the light show in there. My mom fell asleep halfway. She swears she was resting her eyes."]},
  {ll:[45.5040,-73.5573],r:20,lines:[
    "Behind that old wall the Sulpicians have kept a garden for centuries. I saw it once on a heritage day. Felt like being let in on a secret.",
    "Dollier de Casson, one of the priests here, drew up the first streets. Old soldier. They say he could lift a grown man in each hand.",
    "I lock my bike to this railing every Thursday for choir practice. Nobody's ever touched it. I think the wall scares them."]},
  {ll:[45.5053,-73.5567],r:22,lines:[
    "The Aldred Building went up in 1931, same year as the Empire State. Look how it steps back as it climbs. Little cousins.",
    "Got called up to my boss's office in that building today. Thought I was getting fired. It was a raise. I'm still walking in circles.",
    "Every Art Deco nerd in the world stops right here and takes the same picture. I'm one of them. No shame."]},
  {ll:[45.5048,-73.5582],r:22,lines:[
    "That bank looks like a Roman temple on purpose. 1847. They wanted you to trust them with your money. Worked on my grandpa.",
    "There's a little museum inside with old banknotes and those cast iron piggy banks that move. My son wanted to live in there.",
    "I clean offices in there at night. Under all that marble it's just me and my radio. Best concert hall in the city."]},
  {ll:[45.5036,-73.5582],r:22,lines:[
    "Rue Notre-Dame was the main street of the whole town for a couple hundred years. Every parade came right down this line.",
    "Rue Saint-François-Xavier is named after a Jesuit saint. Funny, in a town the Sulpicians ran.",
    "I bought my wedding shoes in a little shop on this corner. The shop's gone. The shoes still hurt."]},
  {ll:[45.5031,-73.5574],r:20,lines:[
    "The Centaur used to be the stock exchange. 1904. Same architect as the New York Stock Exchange.",
    "Brokers used to yell prices right where the audience sits now. My grandfather was one of them. He'd laugh that it's still a show.",
    "The theatre moved in here in 1969. My parents saw one of the first plays. They don't remember the play, just how nervous they were. First date."]},
  {ll:[45.5027,-73.5582],r:20,lines:[
    "That was the Molson Bank. The beer family ran their own bank and printed their own money. Imagine your brewer paying you in his own cash.",
    "The Molson Bank joined the Bank of Montreal in 1925. The building stayed. Buildings around here are stubborn like that.",
    "Just closed my first deal in an office on this block. Called my mom from right here. First thing she asked was if I ate."]},
  {ll:[45.5032,-73.5594],r:22,lines:[
    "Look at the columns on that old bank. Every bank on Saint-Jacques was trying to look more serious than the one next door.",
    "For a long time this street had more bank head offices than anywhere in the country. Then Toronto took over. We don't talk about it.",
    "My bike chain broke right in front of these columns. A guy in a three piece suit got down and fixed it with me. That's Montréal."]},
  {ll:[45.5012,-73.5603],r:25,lines:[
    "Twenty years walking to work on Saint-Jacques. Same coffee, same corner, same pigeon. I'm pretty sure it's the same pigeon.",
    "Look up at the old buildings here. Some still have bank names carved in the stone. The banks moved away. The stone stayed.",
    "My first job was bike courier on this street. Envelopes from bank to bank all day. Best legs I ever had."]},
  {ll:[45.5009,-73.5568],r:25,lines:[
    "Place d'Youville is long and skinny because it used to be a little river. They put it in a tunnel and built the square on top.",
    "I walk my mom down this square every Sunday. She knows every stone. She says they know her too.",
    "Gave my notice today. Walked straight here and sat down. Didn't even know I was coming here till I arrived."]},
  {ll:[45.5004,-73.5550],r:25,lines:[
    "Marguerite d'Youville was the first saint born in Canada. 1990. My aunt flew all the way to Rome for it.",
    "People called her nuns the grey ones, and in French that also meant tipsy. A mean joke about her husband's liquor business. She kept the name anyway.",
    "They ran Rue Saint-Pierre right through the old chapel. Look, you can see where the wall just stops.",
    "Night shift in two hours. I come stand by these old walls first. Somebody cared for strangers right here long ago. I can do twelve hours."]},
  {ll:[45.5004,-73.5573],r:25,lines:[
    "Rue McGill is where the west wall of the old town stood. One step past here back then and you were outside the fort.",
    "The street's named after James McGill. Fur trader who left his money to start a university. I went there. Still paying it off.",
    "My cousin got married in the hotel on this corner. It rained all day. Best wedding I've ever been to."]},
  {ll:[45.5013,-73.5590],r:25,lines:[
    "Streetcars used to run right down McGill. My grandpa rode one to the port every morning with his lunch in a paper bag.",
    "Look how wide McGill is compared to the other streets down here. Built for wagons full of cargo from the port.",
    "Had my last chemo this morning. Walked all the way here from the metro. Felt like I could keep walking to Québec City."]},
  {ll:[45.5022,-73.5617],r:20,lines:[
    "The guy who drew this entrance was Hector Guimard. Paris has a whole bunch of them. We've got one. That's plenty.",
    "Those two lamps look like big orange bugs. My daughter calls it the bug door. Now our whole family does.",
    "I came up these stairs on my first day in Canada. Two suitcases, no French. Look at me now. Ça va bien."]},
  {lm:/Queen Victoria statue/,ll:[45.5012,-73.5614],r:25,lines:[
    "Before it was Square Victoria, people called it the Haymarket. Farmers sold hay right where these benches are.",
    "The queen came over from London. Marshall Wood made her. She's been rained on here longer than anybody I know.",
    "Me and three guys from the office eat lunch on this bench. Twelve years. We've never once talked about work."]},
  {ll:[45.5005,-73.5619],r:30,lines:[
    "Two Italian architects designed the Tour de la Bourse. When it opened in 1964 it was the tallest building in Canada. For a few years anyway.",
    "The stock exchange moved up here from the old building on Saint-François-Xavier. That one got a theatre. Fair trade.",
    "My first office was way up in that tower. You could see the river from my desk and I never once looked. Don't be like me.",
    "My dad wore a suit to the trading floor in that tower for thirty years. Wore it on weekends too. Didn't own anything else."]},
  {lm:/Victoria sur le Parc/,ll:[45.5008,-73.5622],r:30,lines:[
    "That glass tower with the red V on top is brand new. My niece lives so high up she says the clouds come to visit.",
    "When I was a kid this block was mostly parking. Now it's a tower full of people. Somewhere up there somebody's petting a dog too.",
    "Bought my first condo in there last spring. My couch barely fits. I wave at the river every morning anyway."]},
  {lm:/Banque Nationale/,ll:[45.4993,-73.5614],r:35,lines:[
    "They finished this bank tower in 2023. Watch the crown light up white at night. I saw it go up floor by floor from my window.",
    "My dad worked for this bank forty years. He came to see the new head office and said it looks like the future. Then asked where the bathroom was.",
    "I'm a security guard in there. At night it's just me and the cameras. Smile, buddy, you're on one."]},
  {ll:[45.5026,-73.5619],r:30,lines:[
    "That big building sits right on top of the expressway. Cars run underneath it all day. You'd never know.",
    "This whole area used to be a highway trench and parking lots. They covered it up about twenty years ago. Now people jog here.",
    "I interviewed in that glass building this afternoon. Wore my lucky socks. Tell me they worked."]},
  {ll:[45.5056,-73.5612],r:30,lines:[
    "The coloured glass on the Palais throws pink and green on the sidewalk in the morning. I walk this way just for that.",
    "Inside there's a forest of pink concrete trees. The Lipstick Forest. I sat under them waiting on my first job interview.",
    "Three days at a dentist convention in there. I've seen enough teeth for a lifetime. Yours are very nice though."]},
  {lm:/La Joute \(Riopelle\)/,ll:[45.5040,-73.5612],r:30,lines:[
    "Riopelle made La Joute for the Olympic Park. They moved it here in 2003. It finally gets the crowd it deserves.",
    "Riopelle was born in Montréal, spent years in France, then came home at the end. Most of us come home eventually.",
    "Sat here on our first date. The mist came up and she disappeared for a second. I panicked. She laughed. Six years married."]},
  {ll:[45.5032,-73.5560],r:22,lines:[
    "Rue Saint-Paul is named after Maisonneuve. Paul de Chomedey. The founder got the oldest street. Seems fair.",
    "Every second door on Saint-Paul Ouest is a restaurant now. When my dad had his print shop here it was all ink and paper.",
    "Closed the restaurant at one. Mopped, counted the cash, turned off the lights. Now you. Perfect end to the night."]},
  {ll:[45.5022,-73.5562],r:22,lines:[
    "Back when the town started, Rue Saint-Paul ran right along the riverbank. Everything closer to the water was filled in later for the port.",
    "I lost a front tooth on these cobblestones when I was seven. Bike, curb, gone. I come back and visit the spot.",
    "My boyfriend and I are seeing an apartment upstairs tomorrow. Would you live here? Okay. That's a yes."]},
  {lm:/Pointe-à-Callière/,ll:[45.5026,-73.5542],r:35,lines:[
    "This point is named after Louis-Hector de Callière, a governor. He's the one who signed the big peace with the nations in 1701.",
    "Under the museum there's an old stone sewer from the 1830s. You walk right through it. Smells fine now, I promise.",
    "The museum opened in 1992 for the city's 350th birthday. My whole class came. I got sick on the bus. Still a great day.",
    "They found traces of the very first fort under the museum's new building. Fort Ville-Marie. Right under your paws, more or less."]},
  {ll:[45.5023,-73.5548],r:18,lines:[
    "That obelisk went up for the founders of the city. I nod at it every time I pass. Seems polite.",
    "I sat on this curb the night my band broke up. Twenty years later I still play. Just not with them.",
    "Every kid in this city learns about the founders in school. Then they come here and climb that little fence. Me included."]},
  {ll:[45.4997,-73.5533],r:25,lines:[
    "That building with the little dome was where the harbour commissioners worked. Every ship and every crane in this port answered to that office.",
    "My great uncle was a river pilot. Brought ships up at night. He said when he saw that dome he could finally breathe.",
    "Long day driving the tour bus. Same jokes forty times. Now I'm walking home and a dog finds me. Fair trade."]},
  {lm:/Silo/,ll:[45.4983,-73.5507],r:60,lines:[
    "This point is Pointe-du-Moulin. Old timers say there was a windmill here way back. Now it's the silo's spot.",
    "Grain came in by train and by ship and filled those bins. My grandpa said in the fall the whole port smelled like bread.",
    "Pigeons run that silo now. Thousands of them. They should be paying rent.",
    "I photograph that silo every winter after a storm. The snow sticks to the concrete like icing. Ugly cake. My favourite."]},
  {ll:[45.4962,-73.5548],r:35,lines:[
    "The canal reopened for pleasure boats in 2002. Before that it sat closed for thirty years and hardly anybody came back here.",
    "Flour, sugar, steel. Factories lined this whole canal. A big chunk of Canada's industry got started on this water.",
    "Kayaked here from Lachine with my brother today. Whole length of the canal. My arms are done. My heart's full."]},
  {lm:/Farine Five Roses/,ll:[45.4920,-73.5507],r:60,lines:[
    "That building under the sign was a big flour mill. Bags went out from there to kitchens all over the country.",
    "I proposed facing that sign from across the water. She read Farine Five Roses out loud and said yes. Not romantic. Perfect.",
    "I can see that sign from my bed. When I can't sleep I count the letters. Fifteen. Every time.",
    "When I moved to Calgary for work, I missed that sign more than I missed my ex. I came back. The sign was still here."]},
  {ll:[45.4986,-73.5549],r:30,lines:[
    "I live in the DOMO building. Wellington out front, the silo out back. Tiny balcony, giant sky.",
    "Rue Wellington's named after the duke who beat Napoleon. Pretty big name for a street full of bike racks.",
    "Moved in here last week. Still sleeping on a mattress on the floor. Still the best week of my year.",
    "This end of Wellington was trucks and train tracks when I was young. Now there's a café selling twelve dollar toast. I buy it."]},
  {ll:[45.4970,-73.5537],r:25,lines:[
    "King, Queen, Prince, Duke. Somebody back then really loved the royals. Now these little streets are all designers and espresso.",
    "I work at the gallery on Rue King. Tonight we sold nothing and drank everything. Good opening.",
    "Our office moved down to Rue Queen. Brick walls, floors that creak. I feel like a factory worker who types.",
    "I've been sketching these old warehouses for a book. Fifty drawings in. Every brick is a little different."]},
  {ll:[45.4975,-73.5565],r:30,lines:[
    "In the late nineties the government gave tax breaks to tech companies that moved into these old factories. That's how all the game studios ended up here.",
    "My whole team works in a building that used to make things with big machines. Now we make dragons on computers.",
    "Ten years at the studio today. They gave me a cake shaped like a controller. I ate half of it walking here."]},
  {lm:/ODEA/,ll:[45.4959,-73.5568],r:30,lines:[
    "That tower was built for the Cree, with Douglas Cardinal in on the design. See the curve on the side? It's a canoe.",
    "My friend is Cree. She walked me past here and pointed up at the canoe. She was proud. I was proud for her.",
    "There's a pool on the roof of that thing. I'll never see it. I'm fine down here with you."]},
  {lm:/Source \(Jaume Plensa\)/,ll:[45.4959,-73.5554],r:25,lines:[
    "That big white figure is made of letters from all kinds of alphabets. I found a Korean one. My mom's language.",
    "Jaume Plensa made it. He does these giant quiet figures in cities all over the world. This one's ours.",
    "First night out after a long stay in the hospital. I sat right here and cried looking at this thing. Good crying.",
    "My kids tried to read the letters on it and made up words. Best language I've heard all year."]},
  {ll:[45.4952,-73.5615],r:25,lines:[
    "These little stables are the Horse Palace. Carriage horses slept here for more than a century, right in the middle of the city.",
    "The calèches are banned now. Some nights on this street I swear I still hear hooves on the pavement.",
    "My grandfather drove a carriage out of this stable. Every Christmas he braided red ribbons into the horse's mane."]},
  {ll:[45.4938,-73.5608],r:30,lines:[
    "St. Ann's Church stood right here. Irish families built it. They tore it down in 1970, and now the benches sit where the pews were.",
    "My great grandmother got married in St. Ann's. Now I eat my lunch about where the altar was. I think she'd laugh.",
    "This neighbourhood flooded every few springs back then. The Irish just mopped up and went to work. Tough people.",
    "My family left Griffintown when they cut the expressway through. Dad brought me back once and couldn't find his own street."]},
  {ll:[45.4957,-73.5607],r:25,lines:[
    "These condos were the Lowney chocolate factory. Old guys on my street say the whole neighbourhood used to smell like cocoa.",
    "My first real apartment is in the old chocolate factory. Smells like fresh paint. I'm still waiting on the chocolate.",
    "Got my first paycheque today. Bought a chocolate bar and ate it in front of the old chocolate factory. Felt right."]},
  {ll:[45.4988,-73.5570],r:20,lines:[
    "That little old stone house on Rue William is the Abner Bagg house. Everything around it got torn down and rebuilt. It just stayed.",
    "I walk past that old house every morning and say hi. It's survived worse mornings than mine."]},
  {ll:[45.4999,-73.5437],r:50,lines:[
    "Moshe Safdie designed Habitat while he was still in his twenties. It started as his school project at McGill.",
    "It's 354 concrete boxes stacked like a kid's blocks. Almost every unit gets a garden on somebody else's roof.",
    "The idea was cheap housing for regular families. Now those units cost a fortune. Funny how that goes.",
    "I'm house sitting in Habitat this week. The windows are so big I feel like I'm living outside. I keep waving at boats."]},
  {ll:[45.4980,-73.5420],r:40,lines:[
    "There's a standing wave in the river right off Habitat. People surf it in wetsuits. In Montréal. Even in winter.",
    "Tried surfing that wave last summer. Stood up for two seconds. Told everyone at work it was ten.",
    "Hear that rushing? That water's on its way from the Great Lakes to the ocean. Passing right by us."]},
  {ll:[45.5040,-73.5400],r:50,lines:[
    "This skinny strip was part of Expo 67. Habitat was the star. My mom says the lineups went on forever.",
    "This pier was built out into the river to shelter the harbour. Then Expo came along and filled it with the future.",
    "Best view of downtown is from this side of the water. I drive out here after night shifts and just sit. No radio.",
    "I bike out to the end of the pier and back after work. Some nights the skyline looks fake. You look real though."]},
  {ll:[45.5006,-73.5634],r:30,lines:[
    "The UN's aviation agency has its headquarters right here. Rules for every airline in the world get worked out in that building.",
    "My neighbour translates for the aviation people. Six languages. Still can't tell her kids no in any of them.",
    "Somewhere in there people decide how planes talk to each other. I can't even get my phone to talk to my car."]},
  {ll:[45.5027,-73.5573],r:20,lines:[
    "Rue de l'Hôpital is named for Jeanne Mance's old hospital. It sat down near here before it moved up the hill.",
    "I fixed elevators in these old buildings for thirty years. A few still have brass gates. Those were my favourites.",
    "Sat on these steps refreshing my phone for my bar exam results. Passed. I screamed so loud a pigeon left town."]},
  {ll:[45.5047,-73.5557],r:20,lines:[
    "Rue Saint-Sulpice runs down the side of the church. Empty at night. I come here to practise my lines for auditions.",
    "Lost my wallet on this street ten years ago. A cab driver drove me home for free. I've tipped double ever since."]},
  {ll:[45.5063,-73.5574],r:25,lines:[
    "La Presse had its home on this corner for generations. My grandfather delivered it on his bike before school, in French, in every weather.",
    "I write for a living now. Every time I pass the old newspaper building I stand up a little straighter.",
    "Got a story printed today. Real paper, my name on it. I bought six copies. You want one?"]},
  {lm:/^Place Jacques-Cartier$/,ll:[45.5079,-73.5532],r:40,lines:[
    "This whole square was a governor's garden once. His mansion burned in 1803 and they turned the land into a market.",
    "Funny, right? The square is named for Jacques Cartier but the column up top is for an English admiral. My grandpa called that the Montréal deal.",
    "I paint portraits up here every summer night. You'd be my first client who wags through the whole sitting.",
    "Back when this was the market, farmers drove their carts right up this slope. My great aunt sold eggs here, she told me a hundred times."]},
  {ll:[45.5073,-73.5523],r:28,lines:[
    "The calèches used to line up right at the bottom here. The city banned them at the end of 2019. I miss the clip clop, honestly.",
    "Every New Year's my friends and I meet at the bottom of this square. Same lamp post. Fifteen years running.",
    "I wait tables on one of these terraces. Twelve hours on my feet and you're the first thing that's made me smile since lunch."]},
  {ll:[45.5077,-73.5528],r:18,lines:[
    "There's a street performer on this square who's done the same coin trick for years. I still can't figure it out. Don't tell me.",
    "In summer they close the square to cars and it turns into everybody's living room. Tonight it's yours too.",
    "Every Saint-Jean this whole square sings. I don't know half the words and I sing louder than anybody."]},
  {ll:[45.5082,-73.5537],r:20,lines:[
    "English merchants paid for that column after Trafalgar. In a French town. You can guess how the neighbours felt.",
    "The Nelson up there now is a copy. The old one was wearing out, so they took it down to keep it safe. Like my knees, kind of.",
    "Two hundred years up on that column and Nelson has never once come down to pet a dog. Sad way to live."]},
  {ll:[45.5085,-73.5547],r:20,lines:[
    "That statue across the street is Jean Vauquelin, a French navy captain who fought the British in 1760. They stood him there to stare down Nelson.",
    "I meet my brother by this fountain every Thursday. We argue about hockey for an hour. Same as those two statues, basically.",
    "I got caught in the rain right here my first day in Canada. A stranger shared her umbrella. We're still friends."]},
  {ll:[45.5084,-73.5533],r:16,lines:[
    "This little square is named for Jérôme Le Royer de la Dauversière. He raised the money to start Montréal and never set foot here.",
    "I read on this bench every lunch. The pigeons know my schedule better than my boss does.",
    "Somebody's always playing guitar on this corner. Some nights good, some nights not. I tip both."]},
  {ll:[45.5089,-73.5541],r:28,lines:[
    "City hall burned in 1922. They kept the outside walls, rebuilt the inside and stuck an extra floor on top while they were at it.",
    "My dad always called city hall the wedding cake. It's built in that fancy Paris style with the mansard roofs.",
    "You can just walk into city hall and see the big hall of honour. It's free. Hardly anybody thinks to try.",
    "I finally got my business permit approved in there today. Four months of forms. I'm celebrating with a dog."]},
  {ll:[45.5097,-73.5546],r:22,lines:[
    "The back of city hall looks right out on the old parade ground. Best office view in town, if you ask me.",
    "I clean city hall at night. When the building's empty you can hear those old floors creak like they're talking."]},
  {ll:[45.5101,-73.5552],r:32,lines:[
    "This field was a parking lot when I was a kid. Then they dug it up and found the old city walls right under the cars.",
    "Those walls took about twenty years to build and the town outgrew them almost right away. Same thing happened with my closet.",
    "In 1760 the city surrendered to the British without a shot. All that stone and nobody even used it. I think about that when I worry too much.",
    "I do yoga on this grass on Sunday mornings. Badly. The soldiers who drilled here would laugh at me."]},
  {ll:[45.5101,-73.5564],r:28,lines:[
    "Go look at the stained glass in Champ-de-Mars station sometime. Marcelle Ferron made it in the sixties. On sunny days the whole hall glows.",
    "I usually catch the orange line home right here. Tonight I'm walking instead. You're the reason."]},
  {ll:[45.5086,-73.5528],r:22,lines:[
    "Château Ramezay turned into a museum in 1895. One of the first in the province. Older than my great grandmother.",
    "Fur traders ran their business out of that house for a while. The French trading company kept beaver pelts in there.",
    "When the American army took the city in 1775 they set up in that house. They were gone by the next summer. Bad winter guests.",
    "Every school trip ended up in there. I always got stuck staring at the old stone kitchen down in the basement."]},
  {lm:/Jardin du Château Ramezay/,ll:[45.5084,-73.5523],r:22,lines:[
    "This garden is laid out like the ones from the 1700s. Vegetables, herbs, a little orchard. I come back here just to smell the mint.",
    "There's a pergola back here that's perfect for a phone call you've been avoiding. I just made mine. It went fine.",
    "My grandmother knew the name of every plant in this garden. I know about four. Lavender's one of them."]},
  {ll:[45.5076,-73.5533],r:16,lines:[
    "I've sold watercolours in this lane for nine summers. Sold three tonight. That's a good night in this alley.",
    "Every painting in here is the same five streets. I'd still hang every single one.",
    "The old man who had this corner before me taught me to draw. When he retired he gave me his folding chair. I still use it."]},
  {ll:[45.5084,-73.5521],r:16,lines:[
    "That building was the Rasco, the fanciest hotel in town back in the 1830s. Now it's offices. Even hotels retire.",
    "My grandfather delivered ice to the kitchens on this block. He said the cooks always slipped him a pastry."]},
  {ll:[45.5088,-73.5512],r:22,lines:[
    "Saint-Paul used to run right along the riverbank. All that land between here and the water got filled in later for the port.",
    "I bartend on Saint-Paul. Midnight is when the real Montrealers come out. You fit right in.",
    "I live above a fudge shop on this street. My whole apartment smells like maple. I'm not complaining."]},
  {lm:/Bonsecours Market/,ll:[45.5089,-73.5517],r:40,lines:[
    "This was the main farmers market for more than a hundred years. My great grandparents sold apples out front.",
    "The front faces Saint-Paul and the back faces the river. Boats used to unload their goods right behind it.",
    "I sell handmade jewellery in there. Slow day. You're my best customer so far and you didn't even buy anything.",
    "We had our wedding party in the big hall upstairs. That dome over our heads the whole night."]},
  {ll:[45.5082,-73.5519],r:16,lines:[
    "I lock my bike on this little street every night. Ten years and nobody's taken it. Knock on wood.",
    "This side of the market smells like waffles all summer. I gained ten pounds my first season working here."]},
  {ll:[45.5099,-73.5522],r:18,lines:[
    "That house with the steep roof was Louis-Joseph Papineau's. He led the Patriotes in 1837. My history teacher would cry standing here.",
    "Papineau's house went up in 1785. In the sixties a music critic bought it and fixed it up himself. Got people saving these old places.",
    "After the rebellion Papineau had to run off to the States. Came back years later and lived to be an old man. Comebacks happen.",
    "I pass Papineau's house every morning to get coffee. Feels like I should nod or something."]},
  {ll:[45.5100,-73.5515],r:16,lines:[
    "That corner house is from 1725. Pierre du Calvet, the merchant who lived there, got thrown in jail for helping the Americans.",
    "It's an inn now. We stayed there for our tenth anniversary. Those floors creak in every language."]},
  {ll:[45.5097,-73.5508],r:26,lines:[
    "Look up when you go in that chapel. Little model ships hang from the ceiling. Sailors left them to say thanks for getting home.",
    "Marguerite Bourgeoys got the first chapel built here in the 1650s. It burned down, and this stone one went up in 1771.",
    "Marguerite Bourgeoys rests right in there. First woman saint from Canada. My grandmother named my mom after her.",
    "You can climb the tower in that chapel. Best view of the port and hardly anybody knows.",
    "My uncle was a merchant sailor. He lit a candle in there before every trip. Came home every time."]},
  {lm:/Notre-Dame-des-Navigateurs/,ll:[45.5095,-73.5505],r:18,lines:[
    "The Virgin on top has her arms open to the river. Ships coming up the river saw her before anything else.",
    "There are angels on that roof holding lamps. At night they look like they're waiting up for somebody.",
    "I wave at her every night on my way to the night shift. She's never waved back. Patient lady."]},
  {ll:[45.5104,-73.5525],r:18,lines:[
    "This street is named for the chapel at the bottom. Everything down here ends up leading to that chapel.",
    "I moved into a tiny flat on Rue Bonsecours in March. Still can't believe I get to walk this street to buy milk.",
    "My old dog passed last spring. We walked this street every single night. Thanks for walking it with me tonight."]},
  {ll:[45.5112,-73.5517],r:18,lines:[
    "At Christmas they dress the Cartier house up like it's the 1860s. Garlands, candles, the whole thing. I go every year.",
    "Cartier pushed hard to get the railway built across the country. My great grandfather laid track on that line."]},
  {ll:[45.5116,-73.5512],r:24,lines:[
    "The first train across Canada left from that little station in 1886. All the way to the Pacific. From right here.",
    "That old station was a circus school for a while. Kids learning trapeze where the trains used to pull out.",
    "I rent a place just up the hill. Twelve years and I still take the long way home past this old station."]},
  {ll:[45.5110,-73.5532],r:22,lines:[
    "Notre-Dame was the main street of the old town. The rich families built their stone houses up this end.",
    "The lamps on Notre-Dame make everybody look like they're in an old photo. Even you. Especially you."]},
  {ll:[45.5100,-73.5495],r:28,lines:[
    "Rue de la Commune is named for the common pasture. In the 1600s everybody's cows grazed right along this shore.",
    "When I was young there were sheds and train tracks between this street and the river. They cleared it all out and suddenly we had the water back.",
    "My dad drove a truck down this street when it was all port traffic. He'd never believe there are bike lanes now.",
    "I've walked de la Commune at two in the morning in every season. February's my favourite. Don't tell anyone."]},
  {ll:[45.5107,-73.5500],r:20,lines:[
    "Freight trains used to roll right down de la Commune. My grandma had to wait for them to pass just to cross the street.",
    "I'm a night nurse. I walk this street home at sunrise and the river turns pink. Tonight it's just us though."]},
  {ll:[45.5120,-73.5490],r:28,lines:[
    "This whole end was rail yards when I was a teenager. Now it's condos and a dog run. You'd have hated it back then.",
    "I bought a condo here the year my daughter was born. She learned to walk on this path."]},
  {ll:[45.5076,-73.5516],r:18,lines:[
    "I sell boat cruise tickets on this corner. Every night somebody asks if the river is the ocean. I tell them almost.",
    "Every time I come down the square and hit this corner, the whole port opens up in front of me. Gets me every time."]},
  {ll:[45.5072,-73.5490],r:35,lines:[
    "The ferry to Longueuil and the islands leaves from this pier. Ten minutes on the water and you're somewhere else. Cheapest vacation in town.",
    "I work the boat tour booth on this quay. Six summers telling the same jokes. They still crack me up.",
    "My grandfather said this quay used to be lined with cargo sheds. You could smell coffee and molasses all the way up the hill."]},
  {ll:[45.5073,-73.5470],r:35,lines:[
    "Stand at the end of this quay and you get the bridge, the islands and the whole skyline. I bring every first date here.",
    "I came out here the night I got my citizenship. Stood at the end and just breathed. Six years ago now.",
    "Fireworks nights this pier fills up hours early. I bring a folding chair and two sandwiches. One's for whoever sits next to me."]},
  {lm:/Amphi-Bus/,ll:[45.5070,-73.5503],r:28,lines:[
    "That bus just drove straight into the river. On purpose. My heart stops every single time.",
    "My kid made us ride the bus boat three times today. The splash at the ramp is the whole show for him.",
    "I drove that amphibious bus one summer. Tourists screamed every time we hit the water. Every single time."]},
  {lm:/Grande Roue/,ll:[45.5085,-73.5487],r:38,lines:[
    "That wheel opened in 2017 for the city's 375th birthday. Sixty metres. Tallest one in the country.",
    "The cabins are heated so the wheel runs all winter. I went up in January and it was warmer than my apartment.",
    "I work the ticket booth for the wheel. People come down different. Quieter. I like watching that."]},
  {ll:[45.5084,-73.5476],r:30,lines:[
    "This basin was a working harbour back when the port was busy. Now it's paddle boats and ducks. Good retirement.",
    "Some summer evenings I take a kayak out on this basin. The bridge lights come on and I just float."]},
  {ll:[45.5100,-73.5470],r:35,lines:[
    "This long pier was built for ships and cargo. Now it's joggers and strollers. I love that it got a second job.",
    "My dad and I watched the boats come in from this pier every Sunday. He knew every flag by heart.",
    "I sit out here and call my mom in Manila. Same moon, she always says. She's right."]},
  {lm:/Horloge/,ll:[45.5122,-73.5452],r:38,lines:[
    "There are almost two hundred steps to the top of the clock tower. I counted them with my nephew. Then he made me count again.",
    "The Prince of Wales laid the first stone of that tower in 1919. My great grandmother saw him. She said he was shorter than she thought.",
    "That clock has Roman numerals and I still can't read it fast. Don't tell my kids.",
    "I proposed at the top of that tower. I was so out of breath I couldn't get the words out. She figured it out."]},
  {ll:[45.5126,-73.5446],r:22,lines:[
    "Ships have come up this river since Cartier rowed up in 1535. He couldn't get past the rapids. That's partly why the city's right here.",
    "From the end of this quay you can watch the big freighters slide under the bridge, heading for the Great Lakes. Or coming home.",
    "I come to the end of the pier when I can't sleep. The river doesn't sleep either. We keep each other company."]},
  {ll:[45.5112,-73.5462],r:28,lines:[
    "This beach opened in 2012 and you still can't swim. It's a beach for sitting. Honestly, that's my kind of beach.",
    "Sand, umbrellas and freighters going by. I tell my cousins in Toronto and they think I'm lying.",
    "I came here after my last chemo session. Sat in a chair and watched the boats for an hour. And I'm still here."]},
  {lm:/Science Centre/,ll:[45.5047,-73.5513],r:38,lines:[
    "The Science Centre opened in 2000 inside an old port shed on the King-Edward pier. Good bones, that shed.",
    "They have an IMAX in there. I watched a movie about the ocean and got seasick in my seat. Loved every minute.",
    "My son built a little robot in there last week. It doesn't do anything. He's so proud of it."]},
  {ll:[45.5050,-73.5490],r:35,lines:[
    "This is the King-Edward pier, named for Edward the Seventh. My granddad called it the King's pier like they were old pals.",
    "Tall ships tie up along here some summers. Masts everywhere. Feels like 1800 for a minute.",
    "Eight years working security on this pier. Most nights the big event is a raccoon. Tonight it's you."]},
  {ll:[45.5025,-73.5505],r:40,lines:[
    "The cruise terminal on Alexandra pier got redone a few years back. There's a green roof up there you can walk around on now.",
    "My grandmother came off a boat from Italy at this pier with one suitcase. Sixty years later she had eleven grandkids.",
    "I work the cruise season. Seven months of strangers asking where to get bagels. I always send them to Saint-Viateur."]},
  {ll:[45.4998,-73.5510],r:26,lines:[
    "That spa boat was an old river ferry from the fifties. Now people float around on it in bathrobes. Lucky boat.",
    "My sister works on the spa boat. She comes home smelling like eucalyptus every single day.",
    "A guy in a bathrobe on the boat deck just waved at me. I waved back. That's this city."]},
  {ll:[45.4979,-73.5523],r:22,lines:[
    "That old tug, the Daniel McAllister, was built in 1907. One of the oldest of its kind left in the country. It just rests now, like a retired uncle.",
    "My great uncle worked tugs on this river. He said pushing a big ship felt like walking an elephant on a leash.",
    "Every time I pass that tugboat I want to climb aboard. Some rules I still follow."]},
  {lm:/Pont Jacques-Cartier/,ll:[45.5180,-73.5420],r:100,lines:[
    "That bridge opened in 1930 as the Harbour Bridge. They renamed it for Jacques Cartier a few years later.",
    "Since 2017 the bridge lights change with the seasons and even the weather. My kid tells me the colour every night like a forecast.",
    "For the fireworks they used to close the bridge and people sat right on it to watch. My parents had their first date up there.",
    "I bike over that bridge every morning to get to work. The climb is brutal. The view pays for it."]},
  {ll:[45.5180,-73.5475],r:60,lines:[
    "John Molson started brewing on this stretch of Notre-Dame in 1786. Oldest brewery in North America, my dad would say, beer in hand.",
    "Molson moved the brewing out to Longueuil a few years back. More than two centuries on this spot. The whole neighbourhood used to smell like toast.",
    "My grandfather worked the bottling line at Molson for thirty years. A free case every week. My grandmother was less thrilled.",
    "Every time I walk past the old brewery I swear I can still smell the malt. Probably just in my head now."]},
  {ll:[45.5150,-73.5345],r:120,lines:[
    "Champlain named Île Sainte-Hélène after his wife, Hélène. Four hundred years later we still call it that.",
    "After the War of 1812 the British built a fort over on that island in case the Americans came back. They never did.",
    "The park's named for Jean Drapeau, the mayor who brought us Expo and the Olympics. He thought big. Sometimes too big.",
    "I take the yellow line to the island just to read under a tree. Feels like leaving the city without leaving."]},
  {ll:[45.5118,-73.5340],r:40,lines:[
    "That huge steel sculpture is by Alexander Calder. He made it for Expo 67. Kids climb all over it and I don't blame them.",
    "I got engaged under the Calder. We had to wait for a family to finish their picnic first."]},
  {lm:/Biosphère/,ll:[45.5141,-73.5317],r:90,lines:[
    "Buckminster Fuller designed that dome. It's a museum about the environment now. Not bad for a skeleton.",
    "From the Old Port at night the Biosphère looks like a giant soap bubble. My son thinks it's a dragon egg.",
    "My grade four class went there to learn about the river. We drew climate posters. Mine's still on my mom's fridge."]},
  {lm:/La Ronde/,ll:[45.5222,-73.5345],r:110,lines:[
    "La Ronde opened for Expo 67. My grandpa rode everything that first summer and talked about it for fifty years.",
    "Le Monstre over there is a wooden coaster with two trains racing side by side. I screamed the whole way and I'm forty.",
    "The fireworks competition has launched from La Ronde every summer since the eighties. I've watched from my balcony for twenty years.",
    "I worked the cotton candy stand at La Ronde when I was sixteen. Sticky summers. Best summers."]},
  {lm:/Festival stage · Parc Jean-Drapeau/,ll:[45.5175,-73.5300],r:120,lines:[
    "Osheaga started on that island in 2006. I went to the first one with forty bucks and came home with ten.",
    "Every summer weekend it's another festival on the island. Rock, electronic, metal. My neighbours hate it and I love it.",
    "You can hear the bass all the way over here. My knees are too old for the crowd now, so I dance on the quay.",
    "My daughter's camping at the festival all weekend. I'm out walking so I don't text her every five minutes."]},
  {ll:[45.5005,-73.5228],r:120,lines:[
    "Gilles Villeneuve won the first Grand Prix on this track in 1978. A kid from Berthierville. The whole province lost its mind.",
    "There's a wall at the last chicane they call the Wall of Champions. In 1999 three world champions hit it in the same race.",
    "When there's no race you can rollerblade the whole track. I've done laps where those cars do three hundred.",
    "Grand Prix weekend I rent out my apartment and sleep on my sister's couch. Pays for my whole summer."]},
  {ll:[45.5060,-73.5270],r:120,lines:[
    "Île Notre-Dame didn't even exist before Expo. They built it with rock dug out for the metro.",
    "The casino over there was the French pavilion at Expo 67. My dad says it looked like a spaceship back then too.",
    "The rowing basin on that island was built for the '76 Olympics. I row there at six in the morning. Don't ask me why.",
    "There's a beach on that island where you can actually swim. Not like the one in the port. I go every August."]},
];
// history from all over Old Montréal: any street can tell these
const OLDTOWN=[
  "The metro opened in 1966, and the trains run on rubber tires. That's why it sounds so soft. My dad rode it the first week.",
  "My uncle was at the Olympic Stadium in '76. It took the city thirty years to pay that stadium off. He still says it was worth it.",
  "The guy who designed Mount Royal park also did Central Park in New York. Olmsted. We got the hillier one.",
  "The calèches used to clop right through here. The city stopped them at the end of 2019. I still listen for the hooves sometimes.",
  "They call this the city of a hundred steeples. Mark Twain even joked about all our churches when he came through. Count them on your way home.",
  "The Seaway opened in 1959. Ships from the ocean could go all the way to the Great Lakes after that. My grandpa watched the first ones pass.",
  "The explorers named the Lachine rapids because they hoped the river went to China. It didn't. Good name though.",
  "Schwartz's has been slicing smoked meat since 1928. My grandfather took me when I was six. I still order the same thing.",
  "A real Montréal bagel gets boiled in honey water and baked in a wood oven. Toronto people get upset when I say ours are better.",
  "The Canadiens have won more Stanley Cups than any team. The last one was 1993. I was there on the street. I'm still waiting for the next.",
  "Leonard Cohen grew up in Westmount. There's a giant mural of him on Crescent Street now. He looks down on everybody like a kind uncle.",
  "The first organized indoor hockey game was played in this city in 1875. So really, you live in the birthplace. Show some respect.",
  "Look at the city flag sometime. A fleur-de-lis, a rose, a thistle and a shamrock. In 2017 they added a white pine in the middle for the First Nations.",
  "Before any of this, there was an Iroquoian village on the island called Hochelaga. Cartier came up the river in 1535 and they showed him the mountain.",
  "The Expos played baseball in this city until 2004, then left for Washington. My dad still wears the cap. Won't take it off.",
  "Every July first half the city moves at once. Couches on every sidewalk. It's been that way for generations. My mom calls it the great shuffle.",
  "There's a rule nobody can build higher than the mountain. That's why the skyline stops where it does. I like a city that knows its place.",
  "Saint Joseph's Oratory is the biggest church in the country. My grandmother climbed the steps on her knees once. I took the stairs normally.",
  "The whole city's on an island. People forget that. Every way out is a bridge or a tunnel.",
  "The Olympic tower is the tallest leaning tower in the world. On purpose. I took my kids up it and they made me hold their hands.",
  "Nadia Comăneci got the first perfect ten ever in this city at the '76 Games. The scoreboard couldn't even show it. It said one point zero.",
  "When they suspended Rocket Richard in 1955 people rioted on Sainte-Catherine. My grandpa was there. He never apologized.",
  "Streetcars ran in this city until 1959. My mom said you could hear the bells from blocks away.",
  "The Grand Prix has been on Île Notre-Dame since 1978. They named the track after Gilles Villeneuve. Once a year the whole city smells like tires.",
  "Jeanne Mance came with the first settlers and started the hospital. She's a founder of this city as much as anyone. They don't say that enough.",
  "The Jacques Cartier Bridge opened in 1930. My great-grandfather helped paint it. He said he was never scared up there. My grandma said he lied.",
  "In 1987 countries signed a deal here to protect the ozone layer. The Montréal Protocol. One of the few times the whole world listened.",
  "Mordecai Richler grew up on Saint-Urbain Street and wrote about it his whole life. Every street here has a writer who loved it.",
  "The Jazz Festival started in 1980. Now they shut down whole streets for free shows every summer. Best two weeks of the year, if you ask me.",
  "Marguerite Bourgeoys opened the first school here in 1658. In a stone stable. Everything starts small.",
  "Back in the day the whole town fit inside stone walls. You could walk end to end in fifteen minutes.",
  "The streets down here were laid out in 1672. Same lines. Different shoes.",
  "During Expo 67 there were so many visitors they ran out of hotel rooms. My grandparents rented out our living room.",
  "In 1852 a fire took out more than a thousand houses in one day. Then they rebuilt. That's this city.",
  "These cobblestones were under asphalt for years. They dug them back up in the eighties. Good call.",
  "Half these buildings were warehouses for the port. Now people pay a fortune to live in them. Grain used to sleep where I sleep.",
  "My grandmother remembers when nobody lived in Old Montréal. Just empty warehouses and pigeons. Look at it now.",
  "This was the busiest port in the country for a hundred years. You can still smell the river in the stones.",
  "The first time the electric lights came on down here people stood in the street and clapped. 1880s. I would've clapped too.",
];
// people feeling connected: to the dog, to the night, to their own people
const BOND=[
  "Look at those paws. Tiny little toe beans. Who made you, a professional?",
  "Those ears are doing their own thing tonight. One up, one down. I respect it.",
  "You sit like you're waiting for the bus. Very polite. Very Montréal.",
  "That tail is going so fast you might take off. Careful, buddy.",
  "Who's a good little guy? You are. Yes you. Don't laugh, I bench three hundred, I can say what I want.",
  "Mom. Mom. Look. Can we please get one? I'll feed it before I even feed myself.",
  "Dad, he picked me. You saw it. That means we have to get a dog now. Those are the rules.",
  "He came to me first, babe. You can stop smiling like that, he came to me first.",
  "No, she's sniffing you because you smell like fries. She likes me. There's a difference.",
  "Okay, quick photo. Look here. Perfect. You have no bad angles, that's not fair.",
  "Do you live around here, little one? Do you have a favourite bench? I bet you do.",
  "What's your secret? How are you this happy at one in the morning?",
  "Are you friends with the pigeons? Be honest. I won't tell.",
  "Just finished washing dishes on Saint-Paul since four. You're the best thing I've seen all shift.",
  "Night security, eleven hours of nobody. And then you. Worth it.",
  "Cab's parked, meter's off. I've got two minutes for you, buddy. Maybe five.",
  "My wife keeps saying kawaii. That's cute, in Japanese. She's right, you're very kawaii.",
  "My abuela in Puebla had a dog who crossed his front paws exactly like that. Same attitude too.",
  "Ah, que fofo. Sorry, that's Portuguese. It means you're fluffy and I want to squeeze you.",
  "Flew in from Dublin this morning and I've been awake thirty hours. You just woke me right up.",
  "Back in Texas the dogs are bigger, but none of them have a face like yours, partner.",
  "I'm from Seoul. People there would line up to take your picture. You'd be famous in a week.",
  "We drove up from Vermont for the weekend. Best souvenir would be you, but I think that's illegal.",
  "G'day, mate. Sorry, I know, every Aussie says it. But you look like you'd say it back.",
  "In Dakar my little sister feeds every dog on our street. She'd already be giving you her dinner.",
  "First time in Canada. First real cold, first poutine, first friend. You.",
  "I'm eighty-one. My knees don't bend like they used to, so you'll have to come up here for a scratch. There you go.",
  "When you get to my age you stop pretending you won't talk to every dog. Hello, sweetheart.",
  "Fifty-two years married and we still fight over who pets the dog first. Go see her, she's winning tonight.",
  "Bonsoir, mon beau. Sorry, my English goes to bed after midnight. You understand both anyway.",
  "We walk this loop every night after supper, slow, with the cane. You're a nice change from the pigeons.",
  "Bro. Bro. Look at him. He's sitting like he's posing for an album cover.",
  "Okay, I'm literally filming this. Say something. No? Mysterious. I love it.",
  "Most wholesome thing that's happened all semester and I had a final today.",
  "Can you come to school with me tomorrow? You'd be more popular than me in like an hour.",
  "Our curfew's at midnight and it's eleven fifty. Worth it. Totally worth it.",
  "Line cook, twelve hours on the grill. I smell like bacon, I know. That's why you love me. Fair.",
  "Just closed the hotel front desk. I've been smiling at strangers all night. This one's real.",
  "Cleaning offices downtown all night. You're the first face that was happy to see me.",
  "Bus driver, last run's done. Passed a lot of people tonight, but you're the only one who wagged.",
  "Your nose is ice cold. Were you sniffing the river?",
  "Did you just sneeze at me? Is that a hello? I'm choosing to take it as a hello.",
  "Look at you, tilting your head like you understand every word. Maybe you do.",
  "You've got eyebrows. Why do you have eyebrows? Who approved this?",
  "Those little white socks on your feet. Did you get dressed up for tonight?",
  "Who brushed you? You're shinier than my car.",
  "Oh my god, the little hop you just did. Do it again. Please do it again.",
  "Your belly. You're showing me your belly. We just met. I'm honoured.",
  "You've got a tiny underbite. I love a dog with a flaw. Makes you real.",
  "Can I tell you something? I'm allergic. I'm going to sneeze all night. Totally worth it.",
  "I was having the worst night and you trotted up like somebody sent you. Who sent you?",
  "You just made my whole night and you didn't even try.",
  "I wasn't going to stop. Then you did that little wiggle. Now I'm stopping.",
  "Hi. Yes hello. Hi hi hi. Okay I'm done. No I'm not. Hi.",
  "Sweetheart, if you were a person you'd be the kind who brings soup when somebody's sick.",
  "My little girl's asleep at home. If she knew I met you without her she'd never forgive me. This stays between us.",
  "My coworker Denis says dogs don't like him. I'm going to tell him you liked me. He'll be furious.",
  "My twin sister finally got a dog after we both wanted one forever. Now I'm the jealous one, and you're not helping.",
  "My best friend and I have a bet on who sees the cutest dog this week. I'm winning. It's over.",
  "My son's going to ask what kind of dog you were. I'm going to say the good kind.",
  "Every morning my coworker shows me photos of her dog. Tomorrow I finally have one to show back.",
  "The guys at the garage won't believe a dog walked right up to me. Dogs usually bark at me.",
  "When I was small we had a dog named Biscuit who stole socks. You look like a sock thief too.",
  "Our farm dog back in the Gaspé used to sleep on my boots. You've got the same patient face.",
  "The dog I grew up with would sit right on my feet when I was sad. You just did that. How do you know?",
  "My first dog was scared of the vacuum, thunder and the mailman. Brave about nothing. Loved him anyway. You look braver.",
  "As a kid I used to pretend the neighbour's dog was mine. Can I pretend for one minute?",
  "Grandpa had a dog that walked him to the dépanneur every morning. Do you run errands?",
  "Mommy, it's looking at me. It likes me. Can it sleep in my room? Just one night?",
  "Papa, I'll do the dishes for a whole year. A whole year. Look at its face.",
  "Grandma, you said if I was good all week. I was good all week. This is the dog.",
  "Please please please. I'll name it after you, Mom. That's how much I want it.",
  "He likes my voice better. Listen. Hi buddy. See? Ears up. Your turn. Ears down. I rest my case.",
  "She's wagging at me, not you. You think every dog loves you. Not this one.",
  "Fine, the dog likes you more. But I'm holding the snacks, so let's see in a minute.",
  "Six years together and this is the first argument I'm actually going to win. He's mine.",
  "Okay, dog, settle it. Walk to the one you like. He sat down. Coward.",
  "Hey little guy. I look scary, I know. Tattoos, beard, the whole thing. Inside I'm a marshmallow. Come here.",
  "Aww, look at the wittle feet. Nobody heard that. I'm a bouncer. Nobody heard that.",
  "I unload ships at the port all day. Big containers, loud everything. And then this little guy. Perfect end.",
  "Is that a smile? Dogs can't smile. And yet look at you.",
  "What do you think about all day? Snacks? Me? Probably snacks.",
  "Where are you headed tonight, little one? Got a date? Somebody waiting up?",
  "How many people have you said hi to tonight? Am I in the top ten? Top five?",
  "If I sit here, will you sit here? Let's just sit.",
  "Can you do a trick? No? Me neither. We'll get along fine.",
  "Excuse me, sir, do you have a moment to talk about how handsome you are?",
  "Can I take a picture? I'll get your good side. Both sides are good. Okay.",
  "I take pictures of old buildings for a living. You just bumped them all down the list.",
  "Hang on, let me turn the flash off. There. You look like a movie star under that streetlamp.",
  "This photo's going on my fridge. Right next to my kid's drawings. Big honour.",
  "I'm making you my lock screen. My wife is going to have questions.",
  "Twenty years doing street photography. You're the best model I've had, and you didn't even ask for money.",
  "You smell like the river and somebody's sandwich. My kind of dog.",
  "Two in the morning and I'm sitting on the cobblestones talking to a dog. Best part of my night.",
  "Waitress, just got off. My feet hurt and my face hurts from smiling, but this smile's free.",
  "Your ears are like velvet. Who let you be this soft?",
  "The way you sit with your back legs all sideways. Lazy sit. Same, buddy. Long day.",
  "Your whiskers are tickling my hand. Nicest thing that's happened to me in weeks.",
  "That little sigh you just did. Like an old man in a recliner. I love you already.",
  "How are you this calm with all these people around? Teach me.",
  "Ooh, look who's got a fancy collar. Somebody loves you very much.",
  "You've got a little grey on your chin. Older and wiser than you look, huh?",
  "Oh, you're shy. That's okay. I'm shy too. We'll just stand here being shy together.",
  "Okay, you're a leaner. You lean on people. That's the highest compliment a dog can give.",
  "Look, honey, our grumpy teenager is smiling. Don't make it weird. Just let it happen.",
  "We're on our honeymoon. Our first friend as a married couple is a dog. Good sign.",
  "Mom's a dog person, Dad's a cat person. I'm telling them tonight I've picked a side. Because of you.",
  "I'll describe you to my grandson on the phone and he'll make me send ten pictures. I'll send twenty.",
  "My sister and I haven't agreed on anything since we were kids. We'd both agree on you.",
  "My best friend's dog just had puppies. I said I wasn't ready. You might have changed my mind.",
  "My daughter's studying in Vancouver. She misses our dog more than me. She'll laugh when I tell her about you.",
  "My husband says I'll talk to any dog. He's right. Hello.",
  "I've walked past a hundred dogs tonight. Okay, four. You're the best of the four.",
  "Your tail keeps whacking my shins. I don't mind. Keep going.",
  "My book club is getting a full report on you. You're the plot twist of my evening.",
  "Ma petite puce. That's flea, but in a nice way. It's what we call the cute ones here.",
  "I'm a mail carrier. Dogs usually hate me. You don't. Can you put in a good word with the others?",
  "Paramedic. Long night. Not going to talk about it. Just going to pet you for a sec.",
  "Firefighter, coming off a twenty-four. You smell better than my gear, I'll tell you that.",
  "I work overnights at the dépanneur on the corner. Come by anytime. Free company.",
  "I drive the street sweeper. You're the first one all night to run toward the machine instead of away.",
  "I tune pianos. That little whine you just did was a perfect B flat. Talented.",
  "Kids, gentle hands. Gentle. There you go. See? He loves it.",
  "Oh, you gave me your paw. We're officially friends now. That's a contract.",
  "Three of us from Lisbon and we all want to take you home. We're going to have to share.",
  "Wunderbar. That's all I've got. My English disappears when I see a dog.",
  "My grandmother in Port-au-Prince would say you have good manners. That's her highest praise.",
  "Our dog's at my mom's in Chicago this week. Don't tell her I cheated on her with you.",
  "My parents in Shanghai video call me with their dog every Sunday. Next week I'm showing them you.",
  "My brother and I used to fight over who slept next to our dog. You'd have started a war in our house.",
  "First date tonight. She's in the restaurant bathroom. If this goes badly, at least I met you.",
  "Little ears, little nose, little everything. How are you so little and so much?",
  "You walk like you own the place. I bet you do.",
  "Dogs usually sniff me and walk off. You stayed. I'll remember that.",
  "Bring it in, buddy. Big hug. Okay, small hug, you're small.",
  "You have the face of a dog who's never done anything wrong. I don't believe it, but I love it.",
  "My brother just had a baby and I've been the third-wheel uncle all week. Finally, somebody happy to see me.",
  "Stop being so cute, I have a train to catch. Okay, one more scratch.",
  "I'm a grown man and I just said aww out loud. Don't answer that.",
  "Mom, look, his ears flop when he runs. Mom. Mom. You're not looking.",
  "I'm going to dream about you tonight. That's not creepy, it's a compliment.",
  "My uncle in Beirut had a dog who greeted the whole street like the mayor. You've got that mayor energy.",
  "I'm sixteen, I'm supposed to be too cool for this. I'm not. Come here.",
  "My skateboard and I were having a fight. You won me over. Okay, I'm talking to a dog about my skateboard.",
  "Hold on, I'm writing this down so I remember the exact spot. Here, under this lamp, with you.",
  "My coworkers and I have a rule. Whoever meets the best dog doesn't buy coffee. Free coffee tomorrow, thanks to you.",
  "Hey Nonna, come look. Yes, you can pet him. No, you can't feed him your cannoli.",
  "Our whole family came out for a walk and you got more attention than the baby. She's fine with it.",
  "Is that a bow tie on your collar? A gentleman. My grandfather wore one every day.",
  "Man I gotta tell my best friend about this dog.",
  "Okay hold on, I'm sending a picture of you to my sister. She's going to lose it.",
  "My kid is never going to believe I met you. I'm going to tell it like a legend.",
  "I'm putting you in my group chat. Everyone needs to see this face.",
  "Wait till I tell my roommate. She's been sad all week. This'll fix her.",
  "My dog passed in the spring. You've got his eyes. Thank you for coming over.",
  "I'm calling my grandma tonight and the first thing I'm saying is I met the best dog in Old Montréal.",
  "I had a fight with my brother today. I think I'm going to call him. You made me want to.",
  "My girlfriend's been asking for a dog for two years. I think you just made the decision for us.",
  "I'm going to remember this. Random Tuesday, a dog says hi, everything's fine.",
  "My dad would have stopped and talked to you for an hour. I'm doing it for him.",
  "I just moved here last week. Didn't know anybody. Now I know you. That counts.",
  "My little brother draws dogs all day. I'm going to describe you to him and he's going to draw you. I promise.",
  "You remind me of the dog I had growing up. I'm texting my mom right now.",
  "My best friend lives in Toronto. I'm calling her right now to tell her she's missing out.",
  "I've been in my head all day. You just pulled me right out. Thanks, buddy.",
  "I'm going to tell everyone at work tomorrow. They'll be jealous. Good.",
  "My nephew's birthday is tomorrow. I'm going to tell him I met a dog who knows the whole city.",
  "I swear every good thing in my life started with a random walk like this one.",
  "I don't even know your name and you're the best part of my week.",
  "My wife and I walked here on our first date. She's home sick tonight. I'll tell her you said hi.",
  "Whoever takes care of you is doing a great job. Tell them I said so.",
  "I came out to clear my head after a long shift. Didn't expect a friend.",
  "I'm a nurse. Rough night. You're the first thing that made me smile in twelve hours.",
  "My son is scared of dogs. I'm going to tell him about you. Maybe that changes things.",
  "I'm so far from home. Back home my mom has a dog just like you. I'm calling her.",
  "I wrote in my journal this morning that I wanted something good to happen today. Here you are.",
  "My grandpa used to say a dog picks its people. Did you just pick me? I'll take it.",
  "Hey buddy. I'll tell my daughter about you at bedtime. You're officially a story now.",
  "I've lived on this street ten years and never had a dog say hi. Tonight's the night.",
  "I'm going to sit on this bench and call my best friend. I haven't in months. Thanks for the push.",
  "My ex took the dog. I'm not even mad now. You're better. Don't tell him.",
  "I'm going to tell my mom I made a friend tonight. She worries.",
  "My friends are all at the bar. I'm out here with you. I made the right call.",
  "I just got good news from the doctor. You're the first one I'm celebrating with.",
  "I'm visiting from Lyon. I'll go home and say the best thing in Montréal was a dog. Sorry, Notre-Dame.",
  "My roommate and I haven't talked in a week. I'm going to go home and tell her about you. Icebreaker.",
  "I teach grade three. Tomorrow's show and tell is going to be me describing you for twenty minutes.",
  "If my grandmother saw you she'd try to feed you. That's love where I come from.",
  "My boyfriend proposed on this street last year. I come back every week. Now I'll think of you too.",
  "I'm the oldest guy on my block. You just made me feel twenty again.",
  "I'm saving this moment. Just the sound of the street and you sitting there.",
  "I was going to call in sick tomorrow. You know what, I'm going in. Good mood.",
  "My kids are grown and gone. The house is so quiet. You just reminded me to call them.",
  "My best friend and I used to walk here every night in high school. I'm sending her a voice note right now.",
  "Every dog I meet I tell my late husband about. He'd have liked you the most.",
  "I'm telling the whole bakery tomorrow. I work at five. They need stories at five.",
  "You know what, I'm going to text that person I've been avoiding. Life's short. Look at you.",
  "I'll tell my therapist I met a dog tonight. She'll write it down. It's progress.",
  "My brother and I used to have a dog that sat just like that. I'm sending him a photo, he'll know.",
];
// people telling the dog about their day
const DAY=[
  "Just closed the restaurant. My feet hurt, I smell like fries, and you still like me. Thank you.",
  "First day at the new job today. I didn't know where the bathroom was until two o'clock. I'll get there.",
  "She dumped me over text. Over text, buddy. You'd never do that. You can't even text.",
  "I passed my exam! Four months of studying and I passed. You're the first one I've told, so act happy.",
  "My date is twenty minutes late. If she doesn't show, you and I are getting a hot dog.",
  "Signed my first lease today. My name, on paper, for an apartment. I feel like a real adult and I'm terrified.",
  "We found out this morning. Baby's coming in March. I keep stopping strangers. Now dogs too.",
  "Thirty days without a cigarette. My hands don't know what to do anymore, so I'm petting you.",
  "Visiting my parents this week. I love them. I also needed to walk around the block four times.",
  "Got my first tattoo tonight. It's a tiny sun on my wrist. My mom is going to have opinions.",
  "I burned dinner so badly the smoke alarm went off. We ordered pizza. Honestly, better night.",
  "I nailed the interview. I know I did. They laughed at my joke and they wrote stuff down.",
  "Our team lost eight to one tonight. Rec league, but still. Don't look at me, I'm in mourning.",
  "I fixed my bike all by myself today. Took four hours and a video. It squeaks now, but it rolls.",
  "Last shift at the warehouse tonight. Eleven years. They gave me a cake and a card. I'm going to miss it.",
  "My daughter learned to ride without training wheels today. I ran behind her for two blocks. My knees are done.",
  "Today I finally told my boss no. Politely. He said okay. Ten years I was scared of that word.",
  "I'm sixty-two and I started piano lessons this month. My teacher is nineteen. She's very patient.",
  "Retired today. Tomorrow morning I'm not setting an alarm. I don't know who I am without one.",
  "Got my citizenship today, little one. Took the oath this morning. I've been walking around grinning ever since.",
  "My driving test is tomorrow. I failed it twice. Third time I'm bringing my lucky socks.",
  "I just got off a sixteen hour flight and I can't sleep, so here I am walking. Hi.",
  "My cat ignored me all day. You're doing a much better job.",
  "I sold my first painting today. Forty dollars. To a stranger. I'm framing the receipt.",
  "Defended my thesis this afternoon. Five years. They asked one question I couldn't answer and passed me anyway.",
  "My landlord finally fixed the heat. Three weeks of sleeping in a tuque. Tonight I celebrate with a walk.",
  "I got my braces off today. Look. No, look closer. I can't stop smiling and I don't want to.",
  "Ran my first 10K this morning. Came in second to last. Beat a guy dressed as a banana, so it counts.",
  "My son called me just to talk. No emergency, no money. Just to talk. Best call I've had all year.",
  "Somebody hit my car in the parking lot and left a note with their number. People are good sometimes.",
  "I cut my own bangs tonight. Don't say anything. You have bangs too and I'm not judging.",
  "Moved my mom into a care home today. She was okay with it. I'm the one who isn't. Sit with me a second.",
  "Finished my last chemo session this week. They let me ring the bell. I rang it way too hard.",
  "I quit my job today with no plan. Everyone says I'm crazy. You don't think I'm crazy, right?",
  "We got the keys to our first house today. Our first house. We sat on the floor and ate chips.",
  "Wedding's in three weeks and I still haven't written my vows. Any ideas? You look romantic.",
  "I got stood up. Ordered two coffees and drank both. Now I'm wide awake and talking to a dog.",
  "Spent all day assembling a bookshelf. Two screws left over. It's leaning. It's mine.",
  "I failed my exam. I'll take it again in May. Right now I just want to walk and not think.",
  "My grandson said his first word today. It was dog. I'm taking that personally, in a good way.",
  "Today's the anniversary of my dad's passing. I wanted to be outside. I'm glad I ran into you.",
  "Finally paid off my student loans. Eighteen years. I feel lighter. I might float away.",
  "Six months sober tomorrow. Some days are easy, some aren't. Today was easy. Thanks for making it easier.",
  "My band played our first real show tonight. Twelve people came. Two of them weren't our moms.",
  "I tried to make my grandmother's soup recipe tonight. It tasted nothing like hers. I called her to complain and we laughed for an hour.",
  "I got promoted today. More money, more stress, a bigger chair. Mostly excited about the chair.",
  "I've been practicing my French all year. Today I ordered a whole meal without switching to English. Proud.",
  "Locked myself out of my apartment. Locksmith's coming in an hour. Want to wait with me?",
  "Our baby slept six hours straight last night. Six hours. I'm out here celebrating like it's New Year's.",
  "I adopted a kitten today. Don't tell her I'm talking to you. She's very jealous already.",
  "My sister and I made up today after two years. We cried in a Tim Hortons. Best double double of my life.",
  "Did my first stand up set tonight. Four minutes. One big laugh. I'll live on that for a month.",
  "Turned forty today. Everybody keeps asking how it feels. Honestly? Pretty good. My back says otherwise.",
  "Twelve hours in the kitchen and the chef finally said good job. Two words. I'm still floating.",
  "I planted tomatoes on my balcony this spring and tonight I ate the first one. Best tomato ever grown.",
  "Got a letter from my old teacher today. She remembered me after twenty years. I didn't think anybody did.",
  "My flight home got cancelled. One more night in Montréal. I'm choosing to see it as a gift.",
  "I learned to swim this summer. I'm thirty-five. Nobody laughed at me and I'm still surprised.",
  "My kid lost her first tooth at dinner. The tooth fairy is broke this week, so she's getting a toonie and a drawing.",
  "My boyfriend met my parents tonight. My dad liked him. My dad doesn't like anyone. Big day.",
  "I finally finished the book I've been writing for six years. Nobody's read it yet. You can be first.",
  "Drove a taxi for ten hours tonight. Best tip came from a kid who gave me a sticker. It's on my dashboard now.",
  "Just got back from my high school reunion. Everyone got old except me. That's my story anyway.",
  "I gave a speech at my friend's wedding and didn't cry until the very end. Personal record.",
  "Bought a guitar today. I can play one chord. I played it for forty minutes. My neighbours love me.",
  "Lost my wallet this morning, and a stranger mailed it back with a note. I'm still thinking about that.",
  "Today I said I love you first. She said it back. I've been walking for two hours because I can't sit still.",
  "My kid got into the university she wanted. She screamed, I screamed, the neighbour screamed. Good day.",
  "I got glasses today. Turns out trees have leaves you can see from far away. Who knew.",
  "Night shift at the bakery starts in an hour. You're my coffee before the coffee.",
];
// a few bittersweet ones, kept rare
const SAD=[
  "My mom always wanted a dog like you, but our building never allowed it. She's gone now. I'll pet you twice, once for her.",
  "My grandfather walked this port every evening until he couldn't anymore. I still come for him. Nice to have company tonight.",
  "We said goodbye to our old girl last month. Her leash is still by the door. You've got her same happy trot.",
  "My best friend moved across the world and we barely talk now. She'd have loved you. Maybe I'll write her tonight.",
  "My dad and I never knew what to say to each other, but we both talked to dogs. I think of him every time. Hi, buddy.",
  "This was my husband's favourite street. I walk it alone now, a bit slower. You just made it a little less quiet.",
  "My little brother was scared of everything except dogs. He'd be on the ground with you by now. Okay, I'm getting down there too.",
  "I don't see my kids as much since the divorce. They'd be fighting over who gets to hold you. I'll tell them about you Saturday.",
];
// anywhere else in town
const ANYWHERE=[
  "Bad day. Better now.",
  "I needed this. I didn't even know I needed this.",
  "Ever notice how a dog can fix your whole mood in two seconds?",
  "I was going to stay home tonight. So glad I didn't.",
  "Hey. Whatever's going on, it's going to be okay.",
  "Life's mostly little moments like this. People forget that.",
  "Thanks for stopping. Nobody stops anymore.",
  "This is exactly what I needed today.",
  "I've been smiling at my phone all day. This is better.",
  "Nights like this make the winters worth it.",
  "I always say I'll slow down. Tonight I actually did.",
  "Funny how the best part of a walk is never the part you planned.",
  "I got lost on purpose tonight. Best decision I made all week.",
  "You don't need much. A street, a light, somebody to say hi to.",
  "I used to rush everywhere. Then I realized nobody was waiting for me. Now I walk.",
  "Every street in this city has somebody's best memory on it.",
  "I'm not in a hurry. First time in a long time.",
  "It's the little hellos that keep a city soft.",
  "I keep thinking I should move somewhere bigger. Then I have a night like this.",
  "You can't be sad and pet a dog at the same time. It's science.",
];
let built=false;const said=new Map();let tick=0;
export function initLines(){for(const s of SPOTS){const l=s.lm&&LANDMARKS.find(q=>s.lm.test(q.name));if(l){s.x=l.x;s.z=l.z;}else[s.x,s.z]=geo(s.ll[0],s.ll[1]);}built=true;}
// a line counts as "fresh" if it hasn't been heard in the last 40 lines; never-said first, then the oldest, random among ties
function fresh(pool,strict=true){let best=[],bt=Infinity;for(const t of pool){const w=said.get(t)??-1;if(strict&&w>=0&&tick-w<40)continue;if(w<bt){bt=w;best=[t];}else if(w===bt)best.push(t);}
  if(!best.length)return null;const t=best[Math.floor(Math.random()*best.length)];said.set(t,++tick);return t;}
// the line for wherever this happens: a mix of this spot's own lines (everyday + history), personal "wait till I tell..." lines,
// Old Montréal history and general talk. A pool that has nothing fresh left steps aside for the next one, so nothing repeats soon.
export function lineAt(x,z){if(!built)initLines();const local=[];for(const s of SPOTS)if(Math.hypot(s.x-x,s.z-z)<s.r)local.push(...s.lines);
  const r=Math.random();
  // near a spot: 45% its own lines, 22% love for the dog, 13% their day, 8% Old Montréal history, 9% general, 3% bittersweet
  const order=local.length?(r<0.45?[local,BOND,DAY,OLDTOWN,ANYWHERE]:r<0.67?[BOND,local,DAY,ANYWHERE]:r<0.80?[DAY,BOND,local,ANYWHERE]:r<0.88?[OLDTOWN,local,BOND,ANYWHERE]:r<0.97?[ANYWHERE,BOND,DAY,local]:[SAD,BOND,DAY])
    :(r<0.36?[BOND,DAY,OLDTOWN,ANYWHERE]:r<0.58?[DAY,BOND,ANYWHERE]:r<0.78?[OLDTOWN,BOND,DAY]:r<0.97?[ANYWHERE,BOND,DAY]:[SAD,BOND,DAY]);
  for(const pool of order){const t=fresh(pool);if(t)return t;}return fresh([...BOND,...DAY,...ANYWHERE],false);}
