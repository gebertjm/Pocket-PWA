# Opposite Number: everything, given away

> **The owner is playing this blind. Don't quote, sum up or hint at anything in this file in
> chat, in an issue, in a pull request, in a commit message or in any other document.**

## What's true

The house across the square is this house, **a day behind**. Its evening is your last evening,
answered. The person over there is the electrician who came before you, Ines Varga, sent on the
same job 31 years ago. She's still on her first week. To her, *you* are the house that lights up
with nobody in it.

- The rooms change because the two houses share one set of rooms. A room can't stand in both,
  so each night whatever stood in one is free to stand in the other. The dial is how you ask.
- The house has drawn power for 31 years because *she* has had a lamp on, for what is to her a
  few nights. The job ("find what's switched on and turn it off") is to turn off her light.
- So the last choice of the whole game isn't a puzzle about the house. It's what to do about
  the job sheet.

Nothing in stage 2 says this. Stage 2 plants it: her handwriting, a date that doesn't fit, a
parcel whose stamps are too old, a voice on the telephone that asks *you* who's there.

## How it's told

Nobody explains anything. There are four ways to hear from her, and each is slow:

1. **The windows.** What she lights, each night.
2. **The doorstep.** What's there in the morning. Things cross the square overnight.
3. **The telephone** in the hall. It rings some mornings. There's never more than a sentence.
4. **Her marks.** Pencil on door frames and the backs of things, signed with a small V.

## The language of the windows

Every evening the other house shows a picture of 5 by 9, windows lit or dark. It's always one
of two things, and working out which is the first real discovery:

- **A plain picture** asks for the same one back. That's the first thing anybody tries.
- **A picture with the ground-floor middle window lit** (the front door's own) is a *question*:
  it wants the answer to it, and not itself.

Yours counts if the windows you've lit, **less the front hall**, are the ones asked for, *or*
the ones asked for seen **the other way round** (left for right), since she sees your front as
a mirror sees it. Nobody has to know that. It's why a wrong-way-round answer still works, and a
note later thanks you for "writing so that I can read it", or the reverse.

Extra lit windows spoil it. Lamps are yours to light or not, so what you build is only the
paper, and the lamps are the ink.

## Stage 2, night by night

It moves on when it's answered, never by the calendar. A night that isn't answered shows the
same picture again, so that nothing can be missed.

| # | She shows | It wants | What's on the step next morning |
|---|---|---|---|
| 1 | Three in a row, third floor up | The same | **Her pencil.** From now on your map keeps marks. And a card: "So there IS somebody." |
| 2 | A cross of five | The same | **The service key**: a low door in the hall, which goes down to the cellar. And a slip under the door, for the next one. |
| 3 | A seven-segment "4", door lit | A question: what comes after 1, 4, …? No: see *The count* | **The spare dial**: once a day, another three rooms at a door |
| 4 | An arrow, door lit | See *The arrow* | **The jemmy's twin**: two walls a day may be opened |
| 5 | A face: two eyes and a flat mouth | See *The face* | **A photograph** of this front, with your own lights in it. The end of the stage |

### 3. The count

She shows a number made of windows. The slip on the step next morning reads, in her hand, "How
many of you are there?" The answer is a number too: **how many people are in the house**, which
is one. So: one window lit, any window, and nothing else. (A player who lights a figure 1, a
column of three or more, is right as well.)

Why it's fair: the card asks a question with a number for its answer, the picture is a number,
and the front-door lamp is lit, which by then they've seen means a question only if they
compare the nights. If it's missed three nights running, the telephone says: "Just you, then?"

### 4. The arrow

An arrow, pointing up at a dark window on the top floor but one. It wants **that one window**
lit: the one the arrow points at. It's the climb: the seventh floor is as far up as it has ever
been worth going, and it's the first answer that's about *where* rather than *what*.

### 5. The face

Two eyes and a flat mouth. Answer with the same face and nothing happens, twice. What it wants
is the same eyes and a mouth **turned up**: you're allowed to cheer her up. The clue is on the
back of the photograph frame in the nursery: a child's drawing of both houses with faces, one
sad and one smiling, and the words "then the other one did too."

The morning after, the step has the photograph: this front, taken from the square, with your
last evening's lights in it. It's dated 31 years ago. That's where stage 2 stops.

## The ordinary detail

Every room has **one clock**, and they're all wrong, each by its own amount. Everybody notices
by the fifth room, and most people will take it for dressing. Each room's clock is always wrong
by the same number of hours. In stage 3 it turns out to be
where the room goes in the house as it was first built.
Stage 2 only had to be consistent about it: `clock` in `app/opposite/deck.js`, and the map
notes what a room's clock said once you've looked at it.

What the number means, on the map in the notebook: `hours ahead = column`, 1 to 5 from the
left, and `minutes ahead, in fives = floor`, 1 to 8 as the map numbers them. So a room with a
clock 2 h 35 ahead belongs in the second column on the seventh floor. Thirty rooms, thirty
different places. The front hall's clock is the only one that's right, because it's where it
belongs.

## The drop

Rooms marked `well` have a dumb waiter in the corner. A column of them, one over the other down
to the ground, makes a shaft to the cellar, and what you put in at the top is kept. In stage 2
the cellar has a shelf, a fuse board that's dead and a locked cage. There are two heavy things
to send down: **the accumulator** (in the workshop) and **the trunk** (in the box room).

- The accumulator at the foot of the shaft wakes the fuse board. From then on every day starts
  with a fuse more, and the second floor's doors are never locked.
- The trunk holds her work clothes, a job sheet like yours with the same wording and another
  name, and a paper bag of sandwiches that are still fresh.

Neither is needed to finish the stage. Both are for people who go looking.

## Her voice

Practical, dry and a bit too cheerful. She signs V. She never says what year it is, because
it hasn't crossed her mind that it's in question. She's 29. She says "the job" and "the firm".
She doesn't like the nursery.

## What it must not do

- It mustn't say "time", "past", "31 years ago" and "her" in one place.
- It mustn't have a villain, a ghost or a death.
- The first answer must be found by nearly everybody without help, and the third by most people
  within four nights. Each step has a second clue that comes by itself after three misses.

# Stage 3: the climb

## The idea

**A room that's drafted into the place it was built for stays there.** Its clock strikes and is
right from then on, and every morning after, it's already standing. Nobody says so. There are
four ways to find out, in the order most people will meet them:

1. By accident. From the morning after the photograph, a door often has on its dial the very room
   that belongs behind it (`DRAWN` in `plan.js`, 22 in 100). Somebody who drafts as they please puts one right within a few days,
   and the clock strikes: "It strikes, and it's right. Something settles in the walls."
2. The next morning that room is still there, on the map, with a mark on it.
3. Her asks, which are about exactly this (below), and her pencil in the new rooms.
4. The schoolroom's blackboard: "HOURS go along. MINUTES go up, in fives."

So the macro puzzle is the house itself: work out where thirty rooms go, from what their clocks
say, and build it over many days. Every room put right makes the next day longer: walking into
it takes no daylight at all, even when there's none left, it gives what it gives every day, and it
has a door on both sides whatever it had before.

Stage 2's tools all come to matter: the pencil keeps what clocks said, the spare dial asks for
another three, the jemmy makes ways in, and the shaft needs `well` rooms one over another, two of
which (kitchen, landing) are in the same column when they're right.

## The evenings

| # | She shows | It wants | What's on the step |
|---|---|---|---|
| 6 | The smile, door lit, and a slip: "What's the matter with your clocks?" | **One window: any room that's in its right place**, lit, and nothing else | **A lodestone** (a brass weight): once a day, a room you've read the clock of can be *called* to a door |
| 7 | A clock face: a ring with hands at three and twelve (see *The hands*), door lit | The place it points at: hours along, minutes up. **That one window** | **Her watch.** The notebook works out every clock that's been read as a place: a faint name on the map. It comes after the question that it would give away |
| 8 | Nothing at all. A dark house, for the first time | **A dark house.** No lamp at all but the hall | **The cage key**, with a note: "Thank you. I wanted to see whether it was you or the house" |
| 9 | Her own house as it stands: the hall and eight rooms, the same ones every time | **Yours the same**: seven or more rooms in their right places, all lit, and nothing that isn't | **The roof key** |

### The hands

The picture is a dial in windows with no numbers. What makes it fair is the slip with it: "If
mine's 3 h 25 ahead where do I LIVE?" That's the third column, the fifth floor.

### Nine

It's a big day, and it's meant to be. By then there are usually eight to twelve rooms settled. The
notebook says how many are right. Lighting *all of seven or more* and nothing else is
what counts, whatever they are. She doesn't mind which.

## The cage

In the cellar. The cage key opens it. In the crate: a mains switch, painted red, with its seal
on, and the tag the firm puts on a job. Yours has yesterday's date. Hers, still wired to the
other side of the same switch, has the same day, 31 years before. It's the thing the job sheet
wants turned off: the house across the square is on your meter, and always has been.

It can't be thrown yet. "It's stiff. It wants somebody at the other end."

## The top

The top middle window (column 3, floor 8) belongs to the **clock room**, which is the house's
own clock, and is only ever offered there, once the roof key's been found, and always then. It costs three
fuses. In it, one tall clock has two dials. One is yours and one is hers, and hers is a day behind.

What it says when it's touched: the clock has two weights on one chain. When one goes down the
other goes up. Two houses, one day between them.

## The first ending

In the clock room with the roof key, there's the clock's own winding handle. Winding it stops
both hands together. Evening comes by itself. It's drawn back out of the top window this time,
turns, and the other house isn't dark: it lights from the ground up, a floor at a time, as yours
does, and somebody's in the top middle window over there, with a hand up. Then both go out but
for that one window in each.

In the morning there's no slip. The telephone rings, and for the first time it's two sentences
each way. She says what year she thinks it is. You say nothing. She says "Oh."

That's **the first ending**: it says who she is and when, and it doesn't say what to do about the
job sheet. The card says so: "Somebody's home." The switch in the cellar is the fourth stage.

What's true now and wasn't said before: 31 years; a day behind; she's the last electrician. What's
still not said: why the firm sends one every 31 years, what happens if the switch is thrown, and
whose voice said "Hello? Who is this?" on the second morning (yours. It's stage 4's).

## The new rooms

| Room | Place | Why |
|---|---|---|
| A larder | 1, 1 | Low floors only. Daylight, and the dumb waiter |
| A sewing room | 2, 3 | A key, under the machine |
| A billiard room | 3, 3 | Two fuses for one |
| A switch room | 4, 4 | The exchange. Touch it and you hear the line to the other house |
| A darkroom | 5, 6 | A print that's developing. It shows your front as it'll be tonight |
| A spare room | 1, 7 | Her room. Her bag's on the bed |
| A schoolroom | 4, 7 | The blackboard with the rule on it |
| An observatory | 2, 8 | High floors only. The telescope shows a room across the square, by day: one of hers, in its right place. Each look names a room and its window |
| The clock room | 3, 8 | The top |

## How long it should take

`node scripts/opposite/climber.mjs 150`: a bot that goes by the clocks from the start ends stage 3
in 10 days (the middle one; nine in ten within 15, the longest 23). One that takes what comes until
it's given the watch takes 11 (17, 24). Both get there every time. Somebody who drafts carelessly
sees the first room come home on the second day, usually, and nine in ten by the sixth. People
who don't know the rule should take 15 to 25. Each ask has its second
clue after three misses, as before. The lodestone makes sure that luck can't hold anybody up.

# Stage 4: what to do about the job sheet

## What's true, and not said until now

- After the clock's been wound they both know. So she stops drawing questions. **Her house just
  does what yours did the evening before**: the same windows, the same way round as your own front
  looks from the square. It always would have, if she hadn't been busy with lamps.
- The switch in the cellar has an end in each house, a day apart. It has to be thrown at both.
- When it goes, the houses come apart. She walks out on her own Monday, 31 years ago, and gets
  the 31 years. Nobody's lost by it, and nobody's left behind.
- **She sent you.** She stayed with the firm and ended up with the desk. She kept the address and
  the day in a drawer for 31 years, because you'd told her them with your windows, and then she
  wrote a job sheet: "Take as long as it takes." She's 60, and she's in the square.
- Whoever said "Hello? Who is this?" on the second morning was you, ringing out a good deal later.

## The evenings

`shows` is last evening's lights for all of these. Each has a slip the first time, and a call after
three misses.

| # | The slip | It wants | On the step |
|---|---|---|---|
| 10 | "I didn't light those. I'd put everything out. ... Could we both have the SAME thing on, for once?" | Three windows or more, the same two evenings running | **The firm's lever**: in the cellar, it lights or puts out every room that's home, at once |
| 11 | "Every window there is, between the two of us. None of them twice." | 22 windows one evening and the other 22 the next (not counting the halls). It has to be half each: by now all 45 can be built and lit in one day, so without that the other evening could be dark | **The meter card**: a line a year, 31 of them, and the top one's initialled I.V. |
| 12 | "How long have I got to wait?" The same sort of question as the third, with a number for its answer | 31 windows lit, counting the hall. (A house with every room at home and every lamp lit is 31) | **An envelope**, "not till it's off", and how the switch is to be done |

Eleven takes either way round, since she's a mirror.

## The switch

Once the twelfth's answered. Throwing it does nothing by itself: it gives a little and comes back,
and it's noted what time that was. She does what you did the day before. So it has to be thrown
**two days running at the same time of day** (within 20 minutes by the hall clock). Going straight
down both mornings works, and that's fine: what's to be found is that it's two days.

Then it stays down under your hand, and there's a choice: turn it off, or not yet. "Not yet" can be
said as often as anybody likes, and it's asked again the next time.

## Ringing out

Once ten's answered, lifting the receiver in the hall gets a line, once. Somebody picks up and
doesn't speak. You say "Hello? Who is this?" and it goes dead. Nothing says what that was.

## The ending

The switch goes. Every light in both houses goes out from the top down, hers a beat after yours.
(Every window's shown lit as it begins, whatever was lit that day, so that there's something to go
out.) Then it's morning, and it's the front door that's open. The other house is only a house. There's somebody by the lamp post in the square, with
white hair. She puts a hand up. Then the envelope, which is your job sheet's other half. Then a
card: the end.

Afterwards the days go on for anybody who'd like to finish the house. The house opposite has
ordinary lights, different every evening, and the telephone's only a telephone.

It's kept as done from the moment "Turn it off" is chosen (`home` is 3). Whoever leaves before the
envelope's read comes back to a dark evening, and the morning after it. `home` is 4 once it's read.

## How long it takes

A bot that knows what's wanted goes from the first ending to the last in 9 days or so, with one in
ten over 17. Eleven is the long one, since both halves have to be built and reachable on
consecutive days. The lever does for rooms that are home but can't be got to.

## Small things

- The telescope, once there's nothing left to find with it, shows her, at a window, with a hand up.
- A second pencil mark in some rooms, after the first ending.
- All thirty rooms at home: every clock in the house strikes at once.
- `HOUSE` in question nine is mirrored, so that it agrees with the telescope.

# Stage 5: under the surface

## The idea

**The servants' bells.** In every room there's a **bell-pull**: a brass crank on a round plate, by the
window. Each plate has a different small thing engraved on it (a boot, a hare, a moon), which has
nothing to do with what the room is. In the cellar there's a **board of 31 bells**, five across and
nine up with gaps, and that's the house again: each bell is where its room was built to be, with the
same thing engraved under it. It all goes in on the first day and nobody mentions it.

**A pull only works in a room that's home.** Anywhere else the wire's slack: "It turns, and there's
nothing on the end of it." The front hall's always home, so its bell always rings. So for the first
week they're broken fittings, and somebody who tries one again in a room that's struck hears a bell.

**Nine of them, in the right order, in one day, open the door with no handle** in the cellar.
It's possible from when enough rooms are home, before or after either ending. Nothing asks for it.

## The nine, in order

One on each floor. The rhyme goes through a day, from the sun to the moon.

| | Engraved | Room | Window, floor |
|---|---|---|---|
| 1 | The sun | The front hall | 3, G |
| 2 | The cat | A bedroom | 2, 5 |
| 3 | The mouse | A storeroom | 2, 1 |
| 4 | The boot | A gallery | 3, 7 |
| 5 | The crown | A landing | 4, 3 |
| 6 | The ship | A ladder room | 5, 8 |
| 7 | The fish | A laundry | 5, 2 |
| 8 | The star | A study | 4, 6 |
| 9 | The moon | A music room | 2, 4 |

## What has to be worked out, and the ways to it

- **That a pull works once its room's home.** The hall's rings and the others don't. One that was
  slack rings on the day its room strikes, and every day after. Her pencil in the laundry says so. And the
  board's laid out as the house was built.
- **Which nine.** Nine bells on the board are polished and the rest are green. The rhyme names
  them. And a right one answers (below).
- **The order.** The rhyme: three samplers, in the nursery, the sewing room and the schoolroom,
  with three things on each and one, two or three crosses at the foot. The polished bells are
  nine different sizes, biggest first. (The board's words don't mention it. It's to be seen, and
  said to a screen reader.) Her pencil in the storeroom gives the first three, and says what a
  mistake does. And a right one answers.
- **Which room each is.** The plate says, in any room, home or not. The board says *where*, and
  the map says what's there. A bell that's been rung is still swinging when you get down.
- **That it opens something.** The door with no handle in the cellar has a polished bell over it, and
  its plate's blank.

**Answering.** A pull that's next in the order rings as many times as you've got right: the second
twice, the third three times. A wrong one rings once, "and the others go quiet", and begins it
again. It's said as well as heard, and on the board what's swinging is what's been got right so
far. Slack ones don't count either way, nor does the same one twice. It all goes back overnight.

**Whether it can be done.** The nine are all over the house, and a room that's home costs nothing to
go through, so it's a matter of having ways between them. `toTheBells` in `climber.mjs` does it by
the rules: most houses can do it the day after the first ending, and none of those tried took
more than ten days. It wants a few thin walls opened, which stay open, and a few rooms built
for the day to join things up.

Once you've the pencil, the notebook keeps what's engraved in each room you've looked at, as it
does the clocks.

## The housekeeper's room

Not one of the 31. It has no window, so it can't touch any evening. Once it's open it stays open.

**Mrs Orme** keeps the house. It's her dinner that's always hot, her sheets that are ironed and her hem
that's half done: whoever's been doing for the two of them all along. She isn't a ghost. **There's a
third house.** She's as far behind Ines as Ines is behind you, and she's in no hurry. She's noticed both of
them, and thinks of them as lodgers.

All that Stage 5 says is in her **household book**: somebody who eats the dinners, that she goes
round after they've gone up, and that the rooms stay put at night. From the day after you've been, there's a line
more in it, about the bells. In the room: three cups, and three hooks
by the door with **two hand lamps gone and one still there**. It can't be taken yet: "You leave it.
It's somebody's."

What it's worth: **breakfast**. From the next morning there's a covered plate on the floor of the hall and four
more rooms of daylight in every day.

## Put in now, for later

- **The record.** `log` in the save: for each day, what was lit, and which rooms were gone into,
  in order. It's never shown or mentioned. Stage 7 needs it.
- **The samplers' borders.** Each has 15 squares worked along the top, in threes of five, some dark. Put over one
  another by their crosses, they're a front: five by nine. It's Stage 7's, and until then it's a border.
- **The other 22 bells.** At night they ring by themselves (Stage 6).
- **The third lamp.**

## The blind test

A separate Claude played it from the screen alone, from a house with everything wanted at home,
and told only that there was something hidden. It had it all at about its 280th move, with no
guess. It saw what the board was at once, took the size for the order, waited for the samplers
to say which end to begin at, and learnt that a room has to be home from a slack pull. What it couldn't
tell was what a mistake did, so a wrong one says so now. It thought it a little too easy, so the board's words
no longer mention the sizes. It wasn't played again after those two changes.

What it noticed that isn't used yet, and could be: **the painting of a tower with four windows lit**,
which hangs in six rooms and looks like a code, the **big bell with a rope in the clock room**, which can't
be touched, and the hatch over the ladder room. It put the samplers' squares together unasked,
and took them for an evening's lights, so that clue for Stage 7 is fair already.

# Stage 6: nights

## The idea

Mrs Orme's third lamp can be borrowed, and with it you can **stay up** once the evening's over. It
opens three puzzles, one inside the next. Each takes days to set up, and each uses the whole house.

1. **The house at night is yesterday's.** The rooms, their doors and their lamps are as they stood
   at the end of the day before. So today is for laying out tomorrow night.
2. **Her round.** She looks in at seven rooms, always the same, at the same times. To keep
   her company you have to be in each as she comes in, all seven in one night. That means
   every one of them home, and a straight enough way from each to the next in *yesterday's* house.
3. **The roof.** The round draws a bolt. On the roof there are three chairs and nobody in them. She
   sits out when four particular windows are lit, and it's yesterday's lamps that count.

Nothing asks for any of it, and neither ending needs it.

## The lamp

Her book has two lines more from the day after you've first been in: the one about the bells, and one that
says whoever's last up may have the loan of the lamp. Then the hooks give it to you. After that the
card at the end of an evening has **Stay up** beside **Sleep**, except on the night it's all turned off.

## A night

- It starts in the front hall at nine. Every room gone into, and every wait, takes **ten minutes**, and
  the time's at the top of the screen. At six it's light and you go to bed.
- The doors with a room behind them open. The others don't. There are no dials and nothing to take.
- The map shows the house you're walking in, and can walk you to any room in it.
- The cellar can be gone down to from the hall, and waited in. Her own room's locked: she's out.
- **Any room walked through at night stays made up.** It's there on every later night with the doors it
  had, unless yesterday put something else in its place, and its lamp is off. So the house at night
  is built up over as many days as it takes, and a night that went wrong isn't wasted. None of
  it is there by day. (`made` in the save.)
- A day is kept as it stood when the next one begins (`left` in the save). A save from before this
  has no yesterday, so its first night has only the hall and the rooms that are home.

## Her round

She leaves the hall at twenty past nine, goes a room at a time, and stops for two moves in each.

| | Room | Window, floor | Engraved | She's there at |
|---|---|---|---|---|
| 1 | A larder | 1, 1 | An **u**mbrella | 9:50 |
| 2 | A stair hall | 3, 4 | A **p**ear | 11:00 |
| 3 | A sewing room | 2, 3 | A **h**orseshoe | 11:40 |
| 4 | A linen cupboard | 1, 6 | An **a**nchor | 12:40 |
| 5 | A darkroom | 5, 6 | A **t**ree | 1:40 |
| 6 | An observatory | 2, 8 | A **c**omb | 2:50 |
| 7 | A box room | 5, 7 | A **h**eart | 3:50 |

**Up, hatch.** The box room's right under the ladder room, which has one in its ceiling.

Her times leave room for one short detour between any two. Being early is fine. Being late isn't.

What it looks like when you're there: the lamp in the room comes up with nobody near it, the
bell-pull turns, and its bell rings once for each you've kept tonight. If you've only just missed
her, the pull's still moving. When she's in the next room you hear her go by.

The morning after any company there's a card with the breakfast. It says how far you got, or the
first room you weren't in, and that the rooms have been left made up. After all seven it says
she's drawn the bolt.

## The roof

After the seventh, overhead, somebody draws a bolt. From then on the hatch is open at night, in the
ladder room that's home. Before then it's "bolted, and on the outside".

Up there: three chairs facing the square, and a picture cut into the lead of a tall house
with four windows filled in: "IF THERE'S TO BE COMPANY". It's the painting that's hung in seven of the rooms
since the first day: floor 8 window 5, floor 5 window 1, floor 3 window 2, floor 1 window 3. Two of
those are rooms' own places and two aren't, so they want building that day. The ladder room's one
of them.

So: have those four lit and nothing else but the hall, either way round, one evening. Sleep. Then
stay up the night after, when that's the house you're in, and get to the roof. Once the bolt's
drawn she doesn't go round on such a night: nothing rings, and from any window there's a lamp on the
roof across, and nowhere else. If it isn't drawn yet, she goes round first, and is out there
after the seventh. She's there, on the roof across the square, with her lamp. On the middle chair there's a letter and her keys: no door's locked again.

The letter says outright what the household book only let show: hers is the third house, as far behind
Ines as Ines is behind you, and she only gets the nights.

## The ways to each part

- **That it's yesterday's house.** Rooms you didn't build today, and lamps you didn't light today, are
  there. Her book: "I do yesterday's rooms. Today's aren't finished with." Her pencil (Ines's) in a stair hall. On
  the roof, the light on the grass is from the windows you had on yesterday.
- **Where she goes, and when.** In the cellar, the bell that rings is seen to swing. From any window, her lamp's in
  one of the windows across, and it's said which. Footsteps and keys, when she's next door. The
  notebook keeps the ones you've seen, with their times.
- **That rooms stay made up.** The card says so, the next night begins by saying so, and the map marks
  the ones that are only there for that.
- **That it's to be done with her, all in one night.** Her book: nobody's ever kept her company all the
  way, and she doesn't wait. Ines's pencil in a bathroom. The bell counts, and so does the card.
- **The hatch.** The seven plates' first letters. The bolt, overhead, in the room under it. The hatch itself by
  day, and Ines's pencil in a ladder room.
- **The four windows.** The painting, the picture in the lead, and a line in her book once you've been
  up there.

## How it's made

- `nights.js` is the rules, with no screen in them, and `play.js` has the rest under "SPOILERS: the
  night". A night is kept in the save as it goes (`night`), and `left` is the house it's walked in.
- The lamp in your hand casts no shadows. It's at the eye, near enough, so there'd be none to
  see, and it saves drawing a third shadow map.
- Sounds: keys, footsteps, a bolt and a far bell, each with its words on the screen.

## What it plants

- The third chair hasn't been sat in (Stage 8).
- "I only get the nights": hers is the house to look for (Stage 8).
- **The front on the samplers gets an answer.** Lighting those 28 windows takes a whole day, and a
  tester who did it heard nothing back. Now the evening says what it is, and there's a card of thanks with
  the breakfast. It asks for nothing more, so nobody's left looking for what isn't there until
  Stage 7.
- The big bell and its rope in the clock room are still unused.

## The blind test of it

A separate Claude played from the morning after her room was first opened, with only the
screen, in two sittings of about 350 moves each.

- **First sitting, days 16 to 19.** It borrowed the lamp, worked out her whole timetable from the cellar
  in one night, and understood what was wanted. It got three rooms into the round. One miss had cost it two days of
  building, and nothing told it whether it could try again.
- **What changed.** Rooms walked through at night stay made up. The card in the morning says how far you
  got. The line in her book says *all the way*.
- **Second sitting, days 19 to 27, from the same save.** It went all the way round on its third night, found the
  hatch from the bolt and the pencil, matched the picture in the lead to the painting at once, lost one night
  to an empty roof, and met her on day 24. It called the card the most useful clue there was.
- **What changed after that.** The roof says "yet" when the four are lit today. Every night begins by
  saying whose house it is. Her cups and the chairs notice that she's had company. The samplers'
  front gets its answer.

# Stage 7: the long threads

## The idea

Three houses, each a day behind the last and 31 years. So far that's been something to be told. Now it can be
*used*: what's left with Mrs Orme tonight has had 62 years by the morning, and what you light
tonight is hers the night after next. Four puzzles, one inside the next, over a week or more.

1. **The pear.** There's a stick in a pot in the winter garden. Left on her table overnight, it's a tree in the
   square by the morning, as tall as the fourth floor, and it's been there all along.
2. **The tin.** She's hung something in it, outside a window that no room belongs behind.
3. **The evening she'd have again.** It's one of your own. In the tin is an album: she's drawn
   every evening you've had. Three separate things say which one she means, and it's different for everybody.
4. **Three evenings running.** Yours tonight is Ines's tomorrow and hers the day after. Have the same on for three
   evenings and all three houses have it on at once. Over Ines's roof there's another front.

It's open once she's been met on the roof (`late` 4) and the clock's been wound (`home` 1 or more),
and shut on the one night that everything's turned off. Nothing asks for it, and neither ending needs it.

## The pear

- The pot's in the winter garden from the first day, with its label: PEAR. TO BE PLANTED OUT. CROPS IN
  FIFTEEN YEARS, BEST AT SIXTY. Until it's wanted there's nowhere to put it.
- It's carried by hand. It won't go in the dumb waiter: it'd tip over. If it isn't put anywhere by the evening, it's back in the winter garden the next day. On her table there's a clear
  space, and that's where it goes. It's gone in the morning.
- From then on there's a tree by the railings at the right-hand end of the front, and it's in every
  view of the square. **There's one by Ines's railings too, half the size.** There are leaves on the floor of the hall.

Ways to it: her book, once she's been met ("Whatever's left on my table of an evening isn't there by the
morning. It comes to me, sixty-two years before it was put there. So it's no use leaving me dinner. I like a
thing that wants the time."). The label. The space on the table, which is the size of a flowerpot. Ines's pencil in
the winter garden.

## The tin

It hangs outside **window 5 on floor 3**, which is no room's own place, so one has to be built there that
day. Then it's at the window. Ways to it: her book says she's hung something in it "where nobody'll get at
it from the ground". It can be seen hanging there from the windows round it and from the front step,
which say where. And from any room that's built there.

After that there's a pear at that window every day, worth two rooms of daylight.

## The evening

Chosen the morning there's a tree, since it's been cut in that for sixty years by then, and kept (`wish`), so that it doesn't move. It's an evening from the record
with three to seven lit besides the hall, not one of the last two days, and with as few others
like it as can be. One with a window or two that no room belongs behind is liked best, so that there's
something to build, and one with five or fewer, since it's three evenings' work. Everybody's had at least one: the four that bring her out on the roof.

The album has a page for each evening: the front as it was lit, which day, the time it was called a
day, and which room you were in. What she says about the one she means is in three places, and no one of them
need be enough:

- **How many were lit.** On the flyleaf of the album: "There's one I'd have again, for all of us at once."
- **Which room you finished up in.** In her household book.
- **The lowest four floors of it**, cut in the bark of the tree. The rest has grown over in 62 years. It can be
  read by going out of the front door, as soon as there's a tree.

If one of the other evenings in the album is lit, there's a card with the breakfast to say that it isn't that one.

## Three evenings

Lit exactly, less the front hall, either way round, and the same each time. What says that it's to be three:

- "For all of us at once", and that hers comes a night after Ines's, as the letter on the roof says.
- Ines, long ago, on the telephone: "Whatever you have on tonight, I'll have on tomorrow."
- The evening itself says whose have it: "That's the one. It's on in yours." "It's on in yours, and it's on in hers." The morning after the first there's a card: she'll
  have it the night after Ines does. If it's taken off too soon there's another: it had only got as far as her.

Once Ines has gone home (`home` 4) her house has ordinary lights. While this is going on it has yours again, all the same.

On the third evening the view goes on up, over Ines's roof. There's a third front behind it, higher, as if
the ground went on rising, with the same windows lit and somebody on its roof with a lamp. From then on it's
there every evening, with what you had on two evenings before, and at night it can be seen from the roof.

**Between them the house is left as it was**, rooms, lamps and all, so that the second and third evenings
only have to be let come. What's in those rooms isn't to be had twice, and the telephone doesn't ring about
anything else.

In the morning there's a letter with the breakfast, and it's there every morning until it's been read.
She's never seen her own front lit: she's always been inside. Ines had gone up by then, and she'll tell her
about it in the morning. It has to read as an ending, because until Stage 8 it's the end of this.

## What it plants

- Ines missed it, and there's a bell in the house that isn't one of Mrs Orme's (Stage 8).
- The three houses are in one view, and the third chair's still empty (Stage 8).

## What a blind player made of it

Somebody who'd only seen the screen worked out all four, in order, in six days and about 270 taps. What was
changed after it:

- The space on the table was "as big as a dinner plate", and it was taken for a place for a dinner. It's now a flowerpot's,
  and her book says that it's no use leaving her one.
- The second and third evenings were a chore of forty taps each, so the house is left as it was.
- The letter said that none of her bells would wake Ines, which was taken for the next puzzle and cost three nights
  on the roof. It says now that she'll be told.
- The third house had its lights on the wrong side. There's a test for that.
- What's being carried is seen, the card's on the floor to be seen, and the tin's looked at from nearer to.

# Stage 8, in outline

**The bottom of it.** Three houses, three lamps, three people at three windows on one
evening. The third ending is the one where all three see each other. And then a fourth house, with one
window lit, and nothing else said.
