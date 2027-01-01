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
by the same number of hours. In stage 3 the rooms whose clocks agree are the ones that were
always neighbours in the house as it was first built: the hours count columns and floors.
Stage 2 only has to be consistent about it: `clock` in `app/opposite/deck.js`, and the map
notes what a room's clock said once you've looked at it.

What the number means: `hours ahead = column`, 1 to 5 from the left as you face the front, and
`minutes past, in fives = floor`, 1 to 9 from the ground. So a room with a clock 2 h 35 ahead
belongs in the second column on the seventh floor. Twenty rooms, twenty different places. Every
place on the map that's claimed by a room here stays claimed.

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
