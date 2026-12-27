// ============================================================================
//  What the wild animals tell each other when they think it is only them (2026-12-27, the owner: "random conversations ... only for wild animals.
//  they are staying still talking to eachother about a deep story, i want alot, deep rich context that naturally fades the convo and then they part or
//  walk together away"). wildtalk.js puts them on the street and plays these. All invented, all written for this game.
//  A story: who may tell it (a kind, or kinds with a slash, one group for each voice) | how it ends (part, together) | when (day, night, rain, snow, water, park, or nothing)
//  then its lines, each with the number of the voice.
// ============================================================================
const RAW = `
# raccoon, rat | together | night
0 You still go by the blue door?
1 Every night.
0 She's been gone two winters.
1 I know how long she's been gone.
0 They painted it. It isn't even blue now.
1 It's blue underneath.
0 What do you do there?
1 I sit. She used to leave the heel of the bread. Not the soft part. The heel. She said it lasts longer in a pocket.
0 Rats don't have pockets.
1 I never told her. I didn't want her to feel silly.
0 And now? Somebody new lives there?
1 A young man. He burns everything he cooks. He opens the window and says sorry to the street.
0 Does he leave bread?
1 Last night. A whole slice. On the sill, like he'd been told.
0 Who would tell him?
1 That's what I've been sitting there thinking about.
0 Come on. I'll walk with you as far as the door.

# squirrel, squirrel | together | park
0 I found one of his.
1 One of whose?
0 Dad's. Under the third root. An acorn, from the year before we were born.
1 How do you know it's his?
0 He always turned them point down. Nobody else bothers.
1 Did you eat it?
0 I held it. I held it until my hands got cold.
1 He forgot half of what he buried. Mum used to laugh at him.
0 I don't think he forgot.
1 What do you mean?
0 That row of little oaks, by the bench. They're all in a line. Point down, every one.
1 He planted those?
0 He had bad legs that fall. He knew he wasn't going to need them all.
1 So the tree I sleep in.
0 Yes.
1 Oh.
0 I put it back. Point down.
1 Show me where.

# gull, gull | part | water
0 You came back alone.
1 I came back.
0 I'm not asking.
1 There was fog off the point. Four days of it. We flew by voice.
0 That's how my mother did it.
1 You call, and they call. You call, and they call. You get used to it. You stop listening to what it says.
0 And then?
1 And then I called.
0 I'm sorry.
1 I kept going in circles so she'd find the sound. The others went on. They were right to.
0 How long?
1 Till I couldn't lift my wings. I landed on a buoy. It had a bell. I rang it all night with my foot.
0 Somebody might have heard it.
1 That's the thing. In the morning there were eleven of them on that buoy. Strangers. All lost. All followed the bell.
0 And her?
1 No.
0 Eleven, though.
1 Eleven. One of them named her chick after a bell. I go and see it on Sundays.

# fox, raccoon | part | night
0 I was in the paper once.
1 You can't read.
0 Somebody left it on a bench. I saw my own face. I knew it by the ear.
1 What did it say?
0 A child read it out loud. It said, fox seen in the Old Port, experts ask people to keep a distance.
1 That's not so bad.
0 I'd been here six years. I thought I was from here.
1 You are from here.
0 They wrote it like weather. Like something that blew in.
1 They wrote about us too. They called us a problem. My aunt kept it. She was proud of the photo.
0 The child did something, though. She put the paper down and she looked under the bench. Right at me.
1 And ran.
0 No. She folded it so the picture was on the outside, and she put it down where I could see it. And she said, that's you.
1 That's you.
0 Nobody had ever told me before.
1 And the distance?
0 She kept it. Very politely. We both did.

# pigeon, pigeon | together | day
0 Do you remember the way home?
1 We are home.
0 No, the other one. The loft. The man with the whistle.
1 I was an egg when we left.
0 There was a man. He knew us by our feet. He'd take us far away in a basket, and let us go, and drive home fast to be there first.
1 Why take you away at all?
0 So we could come back. That was the whole game. He'd stand on the roof with his face up. I've never seen anyone so happy about something that was already his.
1 So why are you here?
0 Storm. I came down on that statue to wait. Just until it cleared.
1 When was that?
0 Nine years.
1 You could still go.
0 I went last spring. I never told you. I flew all day.
1 And?
0 The loft's gone. It's a parking lot. But I landed anyway, on the third lamp, about where he stood. I walked up and down a bit. So he'd have a time to write in his book.
1 And then you came back here.
0 Fast. To be there first.
1 I wondered why you were out of breath.

# rat, rat | part | night
0 I was born on a ship.
1 Everybody's grandfather was born on a ship.
0 No, me. I was. In a coil of rope, in the middle of nothing. My mother didn't know which country to be angry at.
1 Where was it going?
0 Here. But I didn't know there was a here. I thought the ship was all there was. I thought the sea was the wall.
1 And when it stopped?
0 I thought it had died. The hum went out of the floor. I'd never heard quiet. I cried for the engine.
1 That's the saddest thing I ever heard.
0 Then somebody opened a hatch, and there was a smell. Dirt. I had no word for it. I asked my mother, what is that. She'd been waiting three weeks to say it.
1 Say what?
0 She said, that's the part that stays still.
1 Do you ever miss it? The hum?
0 There's a grate behind the bakery. If you put your chin on it at four in the morning, the ovens come on.
1 And it's the same?
0 It's a different song. But it's the same key.

# raccoon, raccoon | together | night
0 Mum's getting worse.
1 She knew me yesterday.
0 She called you by Uncle's name.
1 I answered. It made her happy. We talked about a boat.
0 Uncle never had a boat.
1 He does now. It's red. They go fishing on it.
0 You shouldn't.
1 Why not?
0 Because it isn't true.
1 She forgets the lids, she forgets the winter, she forgets us. She doesn't forget how to be glad. I'm not taking that one away over a boat.
0 What if she asks me about it?
1 Then tell her the water was calm.
0 I'm no good at that.
1 You told me there was a moon inside the storm drain, when I was small and scared to go in.
0 That was different.
1 I looked for it for a year. Best year I had.
0 What colour is the boat?
1 Red. With a stripe.
0 A white stripe.
1 She'll like that.

# duck, gull | part | water
0 You're not from the pond side.
1 No. You people go south, don't you?
0 They do. I didn't.
1 Why not?
0 Something about my left wing. It works. It just doesn't work for two thousand kilometres.
1 So they left you.
0 I told them to. I made a joke. I said, bring me back a palm tree.
1 And that first winter?
0 The water got smaller every day. By January it was the size of a table. I swam in a circle all night so it wouldn't close.
1 Alone?
0 There was a man who drives the plough. He'd stop on the bridge at three o'clock and turn his lights on the water. He never got out. He'd just sit there till I'd done a hundred turns, and then he'd go.
1 Every night?
0 Forty one nights. When the ice went out he honked. Twice.
1 And the others came back.
0 In April, with stories. Beautiful stories. They asked what I did.
1 What did you say?
0 I said, not much. I made a friend.
1 Did they bring the palm tree?
0 One of them brought a leaf. In his foot. The whole way. He'd thought I meant it.

# squirrel, rat | part | park
0 They cut down the tall one.
1 I heard it. We all did. It came up through the ground.
0 I was in it that morning. I went down to get a drink.
1 Did you lose much?
0 A nest. Forty walnuts. My good view.
1 I'm sorry.
0 That's not it. There was a hollow, near the top. Every squirrel who ever lived there put one thing in it. Not food. Just a thing.
1 What did you put?
0 A button. My grandmother put in a ticket for a boat. Somebody before her put a tooth.
1 Is it all gone?
0 I went to look at the stump at night. Somebody had been there first. All of it was laid out in a row on the flat part. The button. The ticket. The tooth. Washed.
1 Who does that?
0 One of the men with the saws. I smelled his glove on it.
1 They're strange, people.
0 I took the button. I left him a walnut.
1 Did he take it?
0 It was gone in the morning. The rest of it was in a new hollow, two trees down. He'd used a ladder.

# fox, squirrel | part | park
0 You can come down. I've eaten.
1 That's what you'd say if you hadn't.
0 True. Stay up there, then. I just want somebody to tell something to.
1 Tell it to a fox.
0 It's about a squirrel.
1 I'm listening.
0 Last March. Bad snow. I hadn't eaten in five days, and there he was in the open, digging. Old. Slow. I had him before he turned around.
1 I knew him. I think I knew him.
0 He didn't kick. He said, wait, I'm nearly there. He was looking for one he'd buried in the fall. He said, if I find it, you can have us both.
1 What did you do?
0 I waited. I don't know why. He dug for ten minutes. He talked the whole time. His wife, his bad tooth, a kite he saw once.
1 And he found it?
0 He found it. He broke it in two, and he gave me half.
1 Foxes don't eat walnuts.
0 I ate it. It was terrible. I ate every bit. And then I went to look somewhere else.
1 He came home that night. He said he'd had lunch with somebody.
0 How is he?
1 It was his last spring. A good one.
0 I still can't smell a walnut without sitting down.
1 Stay there. I'll throw you one.

# pigeon, rat | together | day
0 Can I ask you something about your foot?
1 You mean your foot. I've got four.
0 I mean, do you still feel it? The missing part of your tail?
1 Every time it rains.
0 I feel my toes. The two that aren't there. They itch at night.
1 How did you lose them?
0 String. Somebody's kite. I walked around in it for a month. It kept getting tighter, and I kept saying, it's fine.
1 We all say it's fine.
0 A woman on a bench held me down and cut it. I hated her. I thought it was the end. I bit her.
1 And?
0 And she had this tiny pair of scissors, from a sewing kit, and her hands were shaking more than I was. She said, I know, I know, I know. She said it the whole time.
1 Did she know?
0 She had two fingers like that. On the left. Bent, and no feeling. She used them to hold the string.
1 Do you ever see her?
0 Tuesdays. She sits. I sit. She says, how are the toes. I say, coo.
1 That's all you say?
0 It covers a lot.
1 It's Tuesday.
0 I know. Walk slowly. I don't want to look keen.

# raccoon, fox | together | snow
0 First snow.
1 First snow.
0 My brother used to stand in it with his mouth open. Every year. Like it was made that morning, and only for him.
1 Which brother?
0 The one who went inside.
1 Inside where?
0 A house. He was hurt, and a family took him in for the winter. A box by the stove. They gave him a name.
1 And in spring?
0 They opened the door. They cried, they really did, and they opened the door for him. He stood on the step. I was right there, behind the fence.
1 And he came to you.
0 He looked at me for a long time. And then he looked at the stove.
1 Oh.
0 I was so angry. I didn't walk down that street for two years.
1 And then?
0 And then it was the first snow, and I thought, who's he standing next to. So I went. And he was in the window, with his mouth open. Against the glass.
1 Did he see you?
0 He put his hand up. I put my hand up. That's all. I go every year now.
1 It's the first snow.
0 I know. I've been standing here trying to be busy.
1 Which way is it?

# gull, pigeon | part | day
0 You lot never leave this square.
1 We've got everything here.
0 I've seen whales.
1 What are they like?
0 Like when the street moves, and it turns out it wasn't a street.
1 I'd be frightened.
0 I was. I was very young. I'd flown out too far, and the sun was going down, and there was nowhere to put my feet. Nowhere. Just water, all the way round.
1 What did you do?
0 I got ready. You know. You fold up inside a bit. And then the water under me went dark, and it rose, and it was warm.
1 No.
0 I stood on it. All night. It breathed so slowly that I counted to sixty between. It never once went under.
1 Did it know you were there?
0 It turned round. It had been going the other way. In the morning I could see the coast.
1 Did you thank it?
0 I didn't know how. So I sang. I've got an awful voice. It went down very gently, like somebody closing a door on a baby.
1 I wish I'd seen that.
0 You've got a fountain.
1 It's a very good fountain.
0 I'll come and see it properly sometime.

# rat, raccoon | part | night
0 I owe you an apology.
1 For what?
0 The winter of the long ice. The bakery bin.
1 That was four years ago.
0 I told everyone it was empty.
1 It was empty.
0 It wasn't. There were six loaves. I'd moved them. I'd counted my family, and I'd counted the loaves, and then I saw you coming with your little ones, and I said it was empty.
1 You said it very fast.
0 You said, thank you anyway. You said it to me nicely. I've heard it every night since.
1 We found something else.
0 I know. I followed you. I wanted to see. You split one frozen apple into five, and you said you weren't hungry.
1 I wasn't.
0 I came back with a loaf. I put it on your step and I ran. I've never told you it was me.
1 I know it was you.
0 You knew?
1 There was a bite out of the corner. A very small bite. With a gap in it.
0 And you never said anything?
1 You never came round again. I thought, he's ashamed, he'll get over it. Four years.
0 I'm slow.
1 The little ones are grown now. The middle one still calls it the angel loaf.
0 Don't tell him.
1 I would never.

# squirrel, pigeon | part | park
0 Do you believe in anything?
1 Crumbs.
0 I mean after.
1 After crumbs?
0 My sister went under a tram. It was very fast. One second she was telling me I had something on my face.
1 Did you?
0 A bit of leaf. I've never found out which side.
1 I'm sorry.
0 I keep thinking she's just across the street, waiting for it to clear. She's got that look. She's bored. She's tapping her foot.
1 Pigeons think it's a roof.
0 A roof?
1 A big flat one, with the sun on it all day. And everybody's there, and nobody has to look up.
0 No hawks.
1 No hawks. And you can see the whole city, but very small, and you can hear one person at a time, if you want to.
0 Do you think she hears me?
1 I think she's telling everyone up there that you've still got it on your face.
0 Left or right?
1 I'd leave it, if I were you.

# raccoon, squirrel | part | night
0 My hands do things without me.
1 Everyone says you're clever.
0 It isn't clever. I touch a thing in the dark, and I know what it is, and I know who had it last. It's a lot.
1 That sounds lovely.
0 I found a ring once. In the canal, in the mud. I put my hand on it and I had to sit down.
1 Why?
0 It had been thrown. You can tell. Lost things are sleepy. This one was wide awake.
1 What did you do with it?
0 I kept it a year. I washed it every night. I don't know why, I just couldn't put it down. And then one evening there was a man on the lock, looking at the water. And my hands got up and walked over.
1 They knew.
0 I put it on the stone, next to his shoe. He looked at it, and then he looked at me, and he made a noise like a door.
1 Did he put it on?
0 No. He held it. He said, I was so angry. He said it to me, to a raccoon. He said, I was so angry, and she was right.
1 And then?
0 He went to the phone box, and he stood outside it for an hour. I couldn't watch.
1 You left?
0 I was halfway home when I heard him laugh.
1 So your hands were right.
0 They usually are. I wish they'd tell me first.

# duck, duck | together | water
0 We should tell them.
1 They're ducklings. They'll figure it out.
0 The small one asked me today. She said, why am I grey.
1 What did you say?
0 I said, eat your weed.
1 That's a good answer.
0 She's a goose, Bernard.
1 I know she's a goose.
0 She's twice the size of you.
1 I know that too. I was there. I sat on that egg for a month. I thought, that's a big one, good for us.
0 What happens in the fall? She'll hear them go over. She'll look up. I've seen her look up already.
1 Then she'll go up.
0 And you'll be all right?
1 No. I'll be terrible. I'll be in the reeds, saying terrible things about geese.
0 And then?
1 And then it's spring, and one of them comes down. And she's enormous, and she lands badly, because I taught her. And I'll know.
0 You taught her to land like a duck.
1 She'll be the only goose in the sky who does it wrong.
0 Let's tell her tonight.
1 Tonight. After supper.

# fox, fox | part | night
0 You smell like the mountain.
1 You smell like fries.
0 I live here now.
1 I heard. I didn't believe it. You used to say you'd never sleep where you couldn't see a star.
0 There's one over the clock tower. I've got used to it.
1 Mother asks about you.
0 What do you tell her?
1 That you're well. That you hunt.
0 I ate a crêpe today. It had sugar on it. A man dropped it and said a bad word.
1 Come home.
0 I can't.
1 You can. Nobody's angry. That was years ago.
0 I left him in the road. I said, run, and I ran, and I didn't look. You were all running. I was the one who said now.
1 It was dark. We were all small.
0 I live next to a road now. I sit there every night, and when something small is waiting to cross, I go first. I stand in the middle, and I make them stop.
1 The cars?
0 They always stop for a fox. They get out their phones.
1 How many?
0 Two hundred and six. There was a family of skunks tonight.
1 I'll tell her that. I won't tell her about the crêpe.
0 Tell her there's a star.

# rat, pigeon | part |
0 Did you ever learn what your name was?
1 I don't think I have one.
0 I've got a number. I was in a building, before. White walls. They wrote it on my ear.
1 Did it hurt?
0 Not much. It was the kindest hand in the place. She'd warm the pen first.
1 What did you do in there?
0 I ran through a maze. There was cheese at the end. It's a joke now, people make jokes about it. But I was good. I was the best one they had.
1 How did you get out?
0 She was supposed to do something, at the end. To all of us. It was a Friday. She stood there with her coat on. She sat on the floor. And then she opened the box, and she opened the window.
1 All of you?
0 All of us. She counted us out. She said our numbers, one by one, like names. I was last. She said, twenty seven, you always did find the way.
1 Twenty seven.
0 I went back to look for her. The building's flats now. But I know her step. She works in a flower shop. She's got a bad knee.
1 Does she know?
0 There's a crack behind the buckets. Every Friday I leave a bit of cheese in it. She's never asked who. But she's stopped sweeping there.

# raccoon, pigeon | part | day
0 You see everything from up there.
1 I see hats.
0 Did you ever see a boy with a yellow kite? He'd be tall now.
1 I see a lot of boys.
0 He used to read to me. Under the stairs, on the third step. He had a flashlight. He'd say, you can't tell anyone you're real.
1 What did he read?
0 A long one, about a boat. We never finished. There were nine pages left. He marked the place with a leaf.
1 What happened?
0 Boxes. A truck. He was in the back seat with his face on the glass. He held the book up, so I could see he had it.
1 So he's got the end, and you haven't.
0 I've made up about forty endings. In some of them the boat's all right.
1 There's a man who sits on the bank steps at noon. Very tall. He eats a sandwich and he doesn't finish it. He looks at the stairs.
0 Lots of people look at stairs.
1 He reads out loud. Quietly. People think he's on the phone.
0 What does he read?
1 I don't follow it. Something about a boat.
0 Since when?
1 Since Monday. He's only got a few pages left, by the look of it.
0 What time is it?

# squirrel, squirrel | part | park
0 I'm not going to fight you for the elm.
1 Good. You'd lose.
0 I know. I'm tired. I've been fighting you for that elm for five years, and I don't like the elm.
1 What?
0 It leans. It's full of ants. I only wanted it because you wanted it.
1 I only wanted it because it was yours.
0 It was never mine. I told you it was mine. I'd just got here. I didn't know anybody.
1 You came up to me and said, get off my elm.
0 It was all I could think of.
1 You could have said hello.
0 Would you have said hello?
1 No. I'd have said, get off my elm.
0 Five years.
1 I practised, you know. In the mornings. Things to shout at you.
0 I liked the one about my tail.
1 That took me a week.
0 So who gets it?
1 Let the ants have it. There's a maple by the wall. It's got two good branches.
0 Two?
1 I'm only saying. They're not very close together.
0 I'd still shout at you.
1 I'd hope so.

# gull, raccoon | part | night
0 The lamp in the tower's been changed. It's whiter.
1 I liked the old one.
0 My father taught me to fly by the old one. He said, keep it on your right, and you can't get lost.
1 Did it work?
0 Every time but one.
1 What happened?
0 He got old. His eyes went. He wouldn't say so. He started staying close. Then he started staying on the rail. He'd say, I like it here, I like the rail.
1 Mine said he liked the ground.
0 So one night I said, I've forgotten the way to the island. You'll have to come. And I flew just on his right, very close, so he could hear me. And I said, I can see the light, can you see the light?
1 And he said yes.
0 He said, of course I can see it, it's on your side. And we went all the way out. He was magnificent. He told me I was holding my wings wrong.
1 And he couldn't see anything?
0 Nothing. He flew eleven kilometres on my voice.
1 Did he know that you knew?
0 When we landed, he put his head on my neck. He'd never done that. He said, you make a very good lamp.
1 And now it's white.
0 It'll do. I still keep it on my right.

# rat, squirrel | together | snow
0 Your breath's showing.
1 I can't sleep. I get like this. I'm supposed to be the one with a plan, and I can't remember where anything is.
0 How many did you bury?
1 Three hundred and something. I made a song so I wouldn't forget. Now I've forgotten the song.
0 Sing what you've got.
1 Two by the bench, and one by the shoe. Then it goes la.
0 La's not a place.
1 I know it isn't a place.
0 My grandmother had a rule for the cold. She said, you don't get through a winter. You get through a Tuesday.
1 It's Sunday.
0 Then you're ahead.
1 What if I don't find any?
0 I've got a warm pipe, half a box of crackers, and eleven cousins who don't stop talking. You'd hate it.
1 I would hate it.
0 They'd ask about your tail. All of them. One at a time.
1 Do they sing?
0 Badly. All winter.
1 Maybe one of them knows how it goes, after the shoe.
0 It's this way. Mind the ice.

# fox, pigeon | part | day
0 You don't fly off.
1 You don't look hungry.
0 I'm not. I'm sad. It's different. It sits in the same place, though.
1 Do you want to talk about it, or do you want me to stand here?
0 Stand there.
1 All right.
0 It's just, I had a den, behind the old wall. We had four, that year. They used to come out in the evening and fall over each other.
1 I remember. I used to watch from the gutter. The one with the white foot.
0 He was always last. He'd stop to look at things.
1 He looked at me once. For about an hour.
0 They all went. That's what they're for. You teach them to go, and they go. I did it right. I did it right, and it's so quiet.
1 They told us it gets easier.
0 Does it?
1 No. But you get better at noticing things. I've got one who lands on the same ledge every morning. She doesn't look down. She just stamps twice.
0 Twice?
1 It means, still here.
0 There's a print by the gate. Every few days. It's there and then it's gone. I thought I was making it up.
1 One foot lighter than the others?
0 Yes.
1 He always was last to go in.

# raccoon, raccoon, rat | together | night
0 Tell him what you told me.
1 It's nothing. It's a dream.
2 I like dreams.
1 I dreamed the lamps went out. All of them, all down the street. And nobody was scared.
2 Were you?
1 No. We all came out. The rats, the cats, the people in their pyjamas. We all just stood there. And you could see everything up there. All that dust.
0 Stars.
1 I didn't know there were that many. I didn't know they'd been there the whole time, behind the lamps.
2 My grandfather saw that. It really happened. The ice came down, and the city went black, and it stayed black for days.
1 Was he scared?
2 He said people carried soup up the stairs to people they'd never said hello to. He said somebody played a piano with gloves on.
0 And then the lights came back.
2 And then the lights came back, and everybody cheered, and went in, and shut the door.
1 That's the part of the dream I woke up on.
0 Say what you said to me.
1 I said, it's a pity you only get it when something breaks.
2 We could sit on the church steps. It's the darkest corner. You can see nine from there.
1 Nine's good.
0 Nine's plenty.

# duck, rat | part | water
0 You're staring at that bottle.
1 There's a letter in it.
0 Can you read?
1 I've eaten enough newspaper to get the idea.
0 What does it say?
1 It says, if you find this, my name is Agathe, I am eight, I live on the river, and I would like to know if the river ends.
0 That's a good question.
1 It's old. The paper's gone soft. She'd be somebody's grandmother.
0 Does it end?
1 You tell me. You're the one who goes.
0 I went once, to where it gets wide. It gets so wide that it forgets it's a river. The banks go off on their own. And it starts to taste of something else.
1 So it ends.
0 I don't think so. I think it's like when somebody's talking, and then they're singing. You can't find the place.
1 I'd like to tell her that.
0 Push it back in, then.
1 Without an answer?
0 Put your foot on it. A wet foot, right on the paper. So she knows somebody read it.
1 There.
0 That's a good foot.
1 Which way will it go?
0 Same way as everything. Let's not watch. It's private.

# pigeon, gull | part | day
0 You ate my egg.
1 I beg your pardon?
0 Three springs ago. The ledge over the pharmacy. I'd only gone for a drink.
1 I eat a lot of things.
0 It had a brown spot, like a thumb.
1 I remember it.
0 I've been looking for you. I had a speech. I had it all worked out. I used to say it to the wall.
1 Say it.
0 I've forgotten how it starts.
1 I had two, that year. They'd stopped calling. When they stop calling, you've got about a day.
0 Did it work?
1 One of them.
0 What's he like?
1 She. She's bossy. She's scared of balloons. She sleeps standing on one leg, and she falls over every single night, and she's surprised every single time.
0 That's my mother. The falling over. That's all of us.
1 I didn't know that. I didn't know it could do that.
0 I'd like to see her.
1 She's on the crane. The one who's shouting.
0 She's loud.
1 She's very loud.
0 Good.

# fox, raccoon, squirrel | part | night
0 I'll say this once. The truce holds until the ice goes.
1 Until the ice goes.
2 Until the ice goes. Can I say something?
0 You're up a lamp post. Say what you like.
2 Who started it? The truce. Nobody ever told me. I just know not to run.
1 It was the flood year. Before any of us. The water came up in the night, and there was one bit of high ground.
2 Where?
1 Under the chapel wall. There was a fox, and there were rabbits, and rats, and an owl who hated everyone. All on a piece of grass as big as a cart.
0 Nine days, the way we tell it.
1 We tell it as eleven.
2 And nobody ate anybody?
0 The fox went round the edge. All night, every night. She kept pushing them back from the water when they fell asleep. She'd say, not tonight.
2 Not tonight.
0 When it went down, she walked off, and she didn't look back. She said, tomorrow I'm a fox again. I'd like a head start for you.
1 So every winter, when it's bad, somebody says it.
2 And then in spring?
0 In spring I'd like a head start for you.
2 That's the nicest threat I ever heard.
1 Go to bed, both of you.

# raccoon, gull | part | rain
0 It rained like this the night I nearly left.
1 Left where?
0 Here. All of it. There was a freight train standing with its door open. It smelled of apples and somewhere else. I had one foot up.
1 What stopped you?
0 Nothing. That's what's strange. I'd nobody here. I'd had a bad year. I'd stopped washing my food.
1 That bad.
0 And I was standing there with my foot up, and a window opened, and somebody called a cat in. You know how they do. They sing it. They sang it three times.
1 And you're not a cat.
0 I'm not a cat. But it was raining, and somebody wanted somebody to come in, and I thought, that's still going on, then. That's still a thing that happens.
1 And the train?
0 It went. I watched it go, all the red lights. I went and sat under that window.
1 Did you ever meet them?
0 No. But I made it a rule. When it rains, I go round, and if there's a small one out, I tell them, go home, somebody's singing.
1 Is somebody?
0 There's always somebody. You just have to stand still long enough.
1 I can't hear anything.
0 Give it a minute.

# squirrel, duck | part | park
0 You've been to the other parks. Is there one of me in the other parks?
1 There are lots of you.
0 No. One like me. Exactly like me. I saw her once. It was only for a second. She was on the back of a truck, going over the bridge, sitting in the branches of a Christmas tree.
1 A squirrel in a Christmas tree.
0 We were four in the nest. That's what I was told. But I remember five. I remember being warm on both sides.
1 Maybe you were in the middle.
0 I was on the end. I was always on the end. And I was warm on both sides.
1 What did your mother say?
0 She said, eat. She said it very quickly.
1 The big park on the hill has a squirrel who talks to the water. She comes down at five, and she looks at it for a long time. I thought she was thirsty.
0 What does she look at?
1 Herself, I suppose. She tips her head. Like you're doing.
0 I do that every morning. In the fountain. I've never told anyone.
1 At five?
0 At five.
1 I'm going over tomorrow. Do you want me to say something?
0 Say, both sides.
1 Just that?
0 She'll know, or she won't.

# rat, rat, pigeon | part | night
0 Move up, he's going to tell it.
1 I'm not telling it. It's silly.
2 Tell it.
1 I went to the opera.
2 You did not.
1 There's a pipe. It comes out behind the third balcony. I was looking for toffees. And the lights went down, and a woman walked out, and she opened her mouth.
0 This is the part.
1 I don't know what she was saying. It wasn't any language I've heard through a floor. But I put the toffee down.
2 Was it sad?
1 It was like she was telling me something that had happened to me. And I'd never told anyone. And she was telling it to a thousand people, and none of them turned round to look at me.
2 What had happened to you?
1 Nothing. That's what I mean. Everything. You know when you're little, and you're lost, and somebody picks you up by the neck?
0 He cried. He doesn't say so.
1 I got dust in my eye. It was a pipe.
2 Do you go back?
1 Thursdays. I've got a place. Last week there was a cushion in it.
0 A cushion?
1 A little one. Red. Somebody had cut it from a seat.
2 Somebody knows.
1 I sat on it with my back very straight.

# fox, rat | part | night
0 Don't run. I'm lost.
1 You're a fox.
0 I'm a lost fox. I followed a smell, and then it stopped, and now everything's stone.
1 What smell?
0 Hay. Warm. A stable. We had one, where I was small. There was a horse who let us sleep on his feet.
1 On his feet?
0 He'd stand still for eight hours. We thought he was asleep. My mother told me later, a horse can't sleep if he's worried about standing on someone. He'd just been awake. All winter.
1 There's no stable here now. There used to be. The stones still have a bit of it, when they're wet.
0 So I'm following something that isn't there.
1 I do it every day. I walk round a table that was taken out before I was born. My father walked round it. I've no idea what it looked like.
0 Doesn't it bother you?
1 It's how I know which floor I'm on.
0 Where was the stable?
1 That wall. Put your nose there, low down. Wait for the wind to drop.
0 Oh.
1 Is that him?
0 That's all of them.
1 I'll leave you to it. Left at the drain, when you're ready. It's a long way, but it isn't hard.

# pigeon, squirrel | part | day
0 There's a man who paints us.
1 Who paints us?
0 In the square. He's got a stool. He does the buildings for the tourists. But he puts us in after, when nobody's looking.
1 How do you know it's us?
0 He put in my bad feather. Nobody puts in a bad feather unless he means it.
1 Am I in one?
0 You're in a lot of them. You're a brown dot by the tree. But he goes over it twice. He gives you a bit of light on the back.
1 I'd no idea.
0 He used to paint a woman. She was in every one. Very small, with a red coat, walking away. Every single one. And then one day she wasn't in it.
1 What happened?
0 I don't know. But he left the place for her. There's a gap, on the left, where the path is. He paints right up to it, and he stops.
1 Still?
0 Until last week. Last week he put something there.
1 What?
0 You and me. On the path. Quite big.
1 In the gap?
0 Right in it. I landed on the easel, and I looked. He said, well, somebody has to.
1 Was I doing something?
0 You were eating.
1 That's fair. That's a good likeness.

# gull, duck | together | water
0 They say you talk to the boat.
1 I don't talk to it. I keep it company.
0 It's a boat.
1 It's been tied there for eleven years. Nobody's come. The rope's gone green. Every spring it rides a bit lower.
0 Whose is it?
1 There was an old man, and a boy. They painted it every May. They argued about the colour, and then they'd do it blue. Every year, a big argument, and then blue.
0 And then?
1 And then one May, nobody. The old man, I suppose. The boy would've been about sixteen.
0 So he grew up.
1 I swim round it. I knock on it, on the wood, with my beak. I don't know why. If it were me I'd want somebody to knock.
0 There was a man on the quay this morning. Thirty, maybe. He stood there with his hands in his pockets for a long time.
1 People stand on quays.
0 He had two tins with him.
1 Tins of what?
0 I didn't look. I was after his sandwich. He was arguing.
1 Who with?
0 That's what was funny. Nobody. He was saying, no, green, green this time, and shaking his head.
1 And?
0 And he had blue on his shoes.
1 Is he still there?
0 Come and see. I'll walk. You're no good at stairs.

# raccoon, duck | part | water
0 I can't swim.
1 All raccoons can swim.
0 I know we can. I can't. I go in up to here, and then it's that night again.
1 What night?
0 We were crossing on the ice. It's quicker. Everyone does it. It made a sound like somebody saying a word.
1 Oh.
0 My wife was behind me. She'd just told me I walk too fast.
1 I was here that winter. I remember that sound.
0 I lay down on it and I put my arm in. All the way to the shoulder. I left it there until I couldn't feel it. And then something took hold of my hand.
1 It was her.
0 It was her. I pulled, and she came up like a loaf out of an oven. She was so angry. She said, you walk too fast.
1 So she's all right.
0 She's fine. She's at home. She swims. She takes the little ones in. And I stand here with a towel, and I count heads.
1 Then what are you afraid of?
0 That it was luck. That I put my hand down in the right place. In the whole river, in the dark. I think about all the other places I could have put it.
1 She was looking for your hand too, you know. That's two of you looking.
0 I'd never thought of that.
1 It makes it a much smaller river.
0 Up to here?
1 Up to there is plenty, for today.

# squirrel, rat, pigeon | part | day
0 I've got news. The bakery man's retiring.
1 No.
2 Which one? The one with the arms?
0 The one with the arms. Friday's his last. I heard him say it to the flour.
1 Thirty one years. My whole family's made of that man's crumbs. We're basically him.
2 He told me once I looked thin. I've never looked thin in my life. He gave me a croissant.
0 He sings when he thinks it's just the bread.
1 He's got a grandson who won't come up from the cellar. He sits on the sacks and draws. The old man goes down every hour and pretends he needs salt.
2 What does he draw?
1 Us. I've got nine of them. They're up in my hall. He gives me eyelashes.
0 We should do something. For Friday.
2 What do we have?
0 Nuts. Dust. A very good button.
1 We could just go in.
2 In the shop? By the door?
1 All of us. In a line. The way they do. We go in, and we stand there, and we don't take anything.
0 And then what?
1 And then he'll see how many we are.
2 He'll cry.
1 He'll say it's the flour.

# rat, gull | part | rain
0 Your wing's hanging.
1 It's fine.
0 It's not fine. You've been standing in the rain for two days.
1 I hit a wire. I was looking at something.
0 What?
1 There's a window, up on the hill side. There's a girl who can't get out of bed. She's got a bird made of paper, on a string. I go by every evening, and I do a loop. It's not a good loop. She claps.
0 And you haven't been.
1 Two evenings. She'll think I went south. She'll think I didn't say.
0 Which window?
1 You couldn't get up there. It's five floors.
0 I've got a cousin on every floor in this town.
1 What would you even do?
0 I don't know. What does she clap at?
1 The end part. I sort of drop, and then I don't.
0 I can drop. I can do that off a curtain rail. I can't promise the second bit.
1 You'd frighten her.
0 I'll wear something white.
1 You'd do that?
0 Sit under the awning. Keep it folded. Third week it'll itch, that's good, that means it's working.
1 Fifth floor. Yellow curtain.
0 Yellow curtain. I'll tell her you're on the ground, and you're being a terrible patient.

# fox, duck | part | water
0 I'm not here for you.
1 I know. You're here for the moon.
0 How do you know that?
1 You come when it's full, and you sit there, and you look at it in the water. Not up. In the water.
0 My sister said she'd put it there for me.
1 Your sister put the moon in the canal.
0 I was very small, and I was ill, and I couldn't lift my head. I could see a puddle, and that was all. And she said, wait there. As if I could go anywhere.
1 And?
0 And she pushed a branch out of the way. That's all it was. A branch. And there it was in the puddle, the whole thing. She said, there. I got it down for you. Don't tell anyone.
1 What a thing to do.
0 I believed it for years. I told my own cubs. I said, your aunt took the moon down once, and it was cold, and she carried it in her mouth.
1 Where is she now?
0 North. She stayed. She'd be old. I don't know if she's anything, now.
1 It's the same one, you know. If she's looking.
0 She never looked up either. She said it hurt her neck.
1 Then there's a puddle somewhere.
0 There's a puddle somewhere.
1 I'll keep my feet still. You get a better one if nobody paddles.

# raccoon, squirrel, squirrel | part | park
0 Which of you broke the lantern?
1 Him.
2 Her.
0 I'm not angry. I want to know how you got in. I've been trying to open that lantern for six years.
1 You have?
0 There's a moth in there. There was. A big green one, like a leaf. She got in through the top, and she couldn't find it again. I used to sit up with her.
2 With a moth?
0 They don't live long. A week, at that size. They don't even have a mouth. They come out, and they look for each other, and that's the whole thing. That's all they're for.
1 That's terrible.
0 I thought so. She didn't. She said, imagine only having one thing to do, and it's that.
2 And she was stuck in a lamp.
0 And he came. The other one. He sat on the outside of the glass, all night. She was on the inside. They had their feet in the same place.
1 And we broke it.
0 You broke it on Thursday. She had till Friday.
2 We were fighting over a chestnut.
0 I know. It was the most beautiful thing I ever saw. This horrible crash, and you two screaming, and the pair of them going straight up.
1 So you're not angry.
0 I brought you a chestnut.
2 There's only one.
0 Yes. I thought you might break something else.

# pigeon, raccoon | part | night
0 Are you awake?
1 It's night. I'm always awake.
0 I'm never up at this hour. I didn't know it was like this. It's a different city.
1 It's the same one. It's just got its shoes off.
0 I couldn't sleep. We had one go today. An old one. He just sat down in the sun and didn't get up. And everybody walked round him.
1 That's what they do.
0 We did it too. That's what I can't stop thinking about. I walked round him. I had somewhere to be. I was going to a crumb.
1 What was he like?
0 I don't know! That's what I mean. Nine years on the same roof. I know he liked the left side. I don't know why.
1 Shall I tell you something? I found him. This evening.
0 You did?
1 I took him to the garden, by the wall, where it's soft. I do that. I've got the hands for it.
0 Every time?
1 When I find them. I say a few words. I say, this one was here. That's all I've got, as I don't usually know them.
0 He liked the left side.
1 I'll go back and add that.
0 Can I come?
1 It's a bit of a walk.
0 I can walk. I've got nowhere to be.

# bunny, squirrel | part | park
0 I used to belong to somebody.
1 Is that where you got the ears?
0 I had a hutch. I had a bowl with my name on it. I couldn't read it. I thought it said water.
1 What happened?
0 She got bigger. She'd come out every day, and then on Sundays, and then she'd stand at the back door and look at me as if she'd left something on the stove.
1 And they put you out?
0 Her father brought me here in a box. He said, look, grass. He said it very cheerfully. He couldn't look at me at all.
1 I'd have bitten him.
0 I thought it was a holiday. I waited by the box for four days. It was raining, and I sat next to the box, not in it, so they'd see me.
1 I remember that box. That was you?
0 You came down and said, that's not a tree, idiot.
1 I was new to conversation.
0 It was the first thing anyone had said to me in months.
1 She comes here, you know. A girl. Tall. She sits on the grass with her school books and she doesn't read them. She calls something. Quietly, so nobody'll hear.
0 What does she call?
1 I thought it was a sneeze. Something like Biscuit.
0 That's what it said.
1 What?
0 On the bowl.

# bunny, fox | part | night
0 You've stopped chasing me.
1 I've got a stitch.
0 You always get a stitch by the wall. Every night, at the same place, and I'm not even running properly.
1 You've noticed that.
0 I've had a lot of time to look behind me.
1 I'm going to tell you something, and I'd like you not to repeat it. I don't like rabbit.
0 You don't like rabbit?
1 I had it once. It was fine. I kept thinking about the ears.
0 Then why are you out here every night, frightening me to death?
1 Because the other one comes from the north side. The big one, with half a tail. He does like rabbit. And he doesn't get a stitch.
0 I've never seen him.
1 No. He sees me chasing you, and he thinks, that one's taken.
0 Three months.
1 Four, on Thursday.
0 I've been having nightmares about you.
1 Good. That's what keeps your legs up.
0 You could have told me.
1 You'd have slowed down.
0 I made a hole under the wall. It's dry. It's a bit big for me. I must have dug it by mistake.
1 How big?
0 About the size of a stitch.

# gull, gull, gull | part | water
0 He's going to jump.
1 He's not going to jump. He's been going to jump since Easter.
2 I can hear you both.
0 We believe in you.
1 We don't, though. We love you. It's different.
2 It's higher than it looks from there.
0 It's a bollard.
2 I fell. The first time. Nobody else fell. You all went off the roof like it was nothing, and I went straight down, past every window. There was a family having soup.
1 You never told us about the soup.
2 A little boy looked right at me. He had the spoon halfway. And I thought, that's the last thing I'll see. Soup.
0 And then you landed in the canvas.
2 In the awning, of the fish shop. It was the best smell of my life. I've never understood it. I was so frightened, and it smelled so good.
1 So it's a good memory.
2 It's both. That's what I can't get my wings round. It's always both.
0 Mine's both too. I just flap louder.
1 I shut my eyes. Every time. I've never seen a take off in my life.
2 You shut your eyes?
1 Why do you think I hit the flag?
0 We could all go together. On three. You can shout about soup.
2 Don't push me.
1 Nobody's pushing. We'll just be standing here. For as long as it takes.

# rat, rat | together | rain
0 Listen. In the pipe.
1 It's rain.
0 Under the rain.
1 I don't hear anything. What is it?
0 It's the old river. The one they put a street on. It's still down there. It never stopped.
1 Who told you that?
0 I've been in it. I was chasing something, and I fell through a floor, and there it was. A whole river, in the dark, with a brick sky. Going along quite happily.
1 Weren't you afraid?
0 I was, and then I wasn't. I sat on the edge. I thought, they covered you up. They forgot you. They gave you a number. And you just kept on being a river.
1 That's a lot to get from a drain.
0 I'd had a hard week.
1 The time when you stopped talking.
0 You came and sat with me. You didn't say anything either. You brought half a biscuit every day, and you put it down, and you left.
1 I didn't know what to say.
0 I heard you, though. Under everything. Every day, that little sound of a biscuit being put down.
1 It was only half.
0 I know. You'd carried the whole one. I could hear you eating the rest outside.
1 I was hungry.
0 It's getting wet. Come home. You can have the dry side.

# fox, gull | part | day
0 What's it like, not touching anything?
1 Flying? You touch it all. It pushes back.
0 I jump, you know. When I'm hunting. Straight up, and then down. There's a bit at the top where nobody's got hold of me.
1 How long?
0 About as long as it takes to say it. I've started doing it when there's nothing there to catch.
1 That's how it starts.
0 My father saw me. He said, what did you get? And I said, nothing. And he said, then what's it for?
1 What did you tell him?
0 I said it was practice.
1 I had an uncle who only walked. Perfectly good wings. He said he'd seen the top, and it was windy, and he'd like to see what they do about doors.
0 Did he find out?
1 He walked into a library, and he stayed three days. He said it was the quietest flock he'd ever met.
0 I'd like to go a bit higher. That's all. Just once. High enough to see where I live.
1 There's a hill behind the grain towers. At the top there's a wall, and on the wall there's a box. If you jump off that into the wind, with your legs out, it holds you.
0 How long?
1 Long enough to change your mind twice.
0 Would you come?
1 I'd go just under you. Not to help. I'd just like to hear what you say.

# raccoon, rat, squirrel | together | snow
0 Everyone got something?
1 I've got string. And a sardine.
2 I've got a bell. It doesn't ring.
0 That's good. She never liked a noise.
1 Is it far?
0 Behind the greenhouse. There's a bump. You wouldn't know unless you knew.
2 I only met her twice. Is it all right if I come?
0 What did she say to you?
2 The first time she said, get down from there. The second time, she said, you got down from there very well.
0 Then you knew her.
1 She taught me to count. She said, you don't need big numbers. You only need to know how many you left home with, and how many you've got now.
0 She raised eleven of us. She had two of her own. I never found out which. I asked her at the end, and she said, oh, I've lost track.
2 She hadn't, though.
0 No. She looked right at me when she said it. She gave me that look. And I thought, all right. I'll leave it there.
1 Do we say something, when we get there?
0 We count. We say how many we are. She'll want to know.
2 I make four with me.
0 There's more coming. Look behind you.
1 Oh. Look at that. All down the wall.
0 Come on, then. Mind her step, it's icy.
`;
export const STORIES = RAW.trim().split(/\n\s*\n/).map((b, i) => { const L = b.split('\n'), [c, e, w] = L[0].replace(/^#\s*/, '').split('|').map(s => s.trim()); return { id: i, cast: c.split(',').map(s => s.trim().split('/')), end: e, when: w || '', l: L.slice(1).map(s => [+s[0], s.slice(2)]) }; });

/* ordinary talk, when Miko walks up to one of them (X). near: just after a story she stood and listened to */
export const REGULAR = {
  any: ['Hey, Miko.', 'Nice evening for a walk. Or whatever this is.', 'You\'re very quick, for somebody that thin.', 'Good street, this. Good smells.', 'I\'m just stretching my legs.', 'You going down to the water?', 'Did you eat? You look like you didn\'t eat.', 'Weather\'s turning. My ears say so.', 'All right?', 'Say hi to your people for me. From a distance.', 'Don\'t mind me. I\'m between things.', 'Is that a new collar? It suits you.'],
  near: ['You heard all that, did you? Fine. It\'s a small town.', 'Oh. Were you there the whole time?', 'You\'re a good listener. It\'s the ears.', 'Don\'t pass that on. Or do. But tell it right.', 'I always feel lighter after. Hungry, too.'],
  night: ['Can\'t sleep either, huh?', 'Best hour. Nobody\'s in a hurry.', 'Careful by the drain, it\'s slippery.'], rain: ['Wet, isn\'t it.', 'I know a dry step. Third one from the corner.', 'You\'re going to smell so much like a dog.'], snow: ['Cold feet?', 'You should have the little boots. No shame in it.', 'Snow\'s fine. It\'s the salt I can\'t stand.'],
  raccoon: ['They changed the lids again. I give it a week.', 'I\'ve got a thing at ten. It\'s a bin.', 'Do I look tired? People always say I look tired.', 'I found a whole umbrella. I don\'t know what to do with it.'],
  rat: ['Mind the tail. Thanks.', 'Somebody dropped a pretzel by the crossing. You didn\'t hear it from me.', 'I\'m off to see a cousin. I\'m always off to see a cousin.', 'I don\'t do small talk. I do small everything else.'],
  squirrel: ['Have you seen a walnut? About so big. Looks like a walnut.', 'Can\'t stop. Well, I can. I\'d rather not.', 'I had a plan for today, and then I saw a bench.', 'You could climb, you know. You\'ve just never tried it angry.'],
  pigeon: ['Coo. I mean, hello.', 'I\'m walking today. The wings are for later.', 'Somebody\'s sitting on my bench. It\'s fine. I\'ll stare.', 'Is this north? No? Fine either way.'],
  gull: ['You going to finish that? You haven\'t got anything. All right.', 'Wind\'s good up top. You\'d hate it.', 'I\'m not shouting. This is how I talk.', 'There\'s a boat in at four. Big one. Messy eaters.'],
  duck: ['Water\'s lovely. It\'s always lovely. That\'s the job of it.', 'I\'m not lost. I like pavements.', 'Do you swim? You\'ve got the legs for it. You\'ve got only legs.', 'Bread\'s bad for us. I\'ve decided not to know that.'],
  fox: ['Relax. We\'re practically cousins.', 'Nice ears. I\'d know.', 'I was never here. You were never here. How are you?', 'I like this street after the shops shut. It breathes out.'],
  dog: ['Hi. Hi. Hi. Okay, I\'m calm.', 'I\'m allowed out by myself. I think. The door was open.', 'Do you want to walk a bit? I\'m going that way. Or your way.', 'Somebody dropped a whole sandwich by the lamp. I\'m not saying it\'s still there.', 'My person is in the café. I\'m guarding the outside.', 'I sat down for nobody today. Then for a man with a biscuit.', 'You smell like a nice flat.', 'I had a bath. I don\'t want to talk about it.'],
  cat: ['Yes?', 'You may walk beside me. Not in front.', 'I\'m not following you. We\'re going the same way.', 'There\'s a warm step two doors down. I\'m telling you because you asked nicely.', 'I heard everything, by the way. I always do.', 'You\'re all right, for a tall one.'],
  bunny: ['Sorry, I nearly ran. It\'s not you. It\'s everyone.', 'Clover\'s good by the wall this week.', 'You\'re fast. I\'m fast. Let\'s never find out.', 'I\'m having a very calm day. Please don\'t bark.'],
};
/* she barks in the middle of it */
export const SHUSH = ['Shh. This is the good part.', 'Miko. We\'re talking.', 'Yes, hello. One second.', 'You can stay. Just sit.', 'Big voice, small dog. Go on, you were saying.'];
