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
