# I. The 1937 sheet: two sheets at once

> **Light spoilers:** that there is a third ground, what its rooms are called,
> and what one sheet does for the other. The game says that much itself, under
> "How it works". The story and every answer are only in
> [spoilers-act-two.md](spoilers-act-two.md).

Stage 7, in 1.44.0. All of it is released together, because a sheet without
its rooms, or rooms without a story, would be half a thing to find.

## The paper test (7.1)

The roadmap asked for a paper test before any screen: is drafting on two sheets
deep, or only more? Bots played drafts of the rules, 60 expeditions a line (so
differences under about 12 points mean nothing).

**The first idea failed.** 1941's Passages and Crossings carry warmth and power
on the first ground. With that kept, and old pipes added underneath:

| | A powered, dark Darkroom | Wins that needed the older sheet |
|---|---|---|
| 1941 alone | 82% | |
| Both sheets | 80% | **2%** |

The older sheet was decoration. A good player would never have turned to it.

**So the newer sheet had to lack something.** On this ground the Passages and
Crossings of 1941 carry nothing, and the pipes under those of 1937 do:

| | Won | Wins that needed the older sheet |
|---|---|---|
| 1941 alone | 0% | |
| Both, 20 coherence to start | 3 to 13% | 100% |
| Both, 24 | 12 to 33% | 100% |
| Both, 28 | 13 to 37% | 100% |

(The lower figure is a bot that doesn't plan its pipes, the higher one that does.)

Two more results settled the rest:

- **A room that must also keep still** makes the pipes matter. Without that, a
  Laboratory next to the Dynamo Room is as good, and the older sheet was needed
  in only 39 to 42% of wins.
- **Knowing both plans pays:** at 24, a bot that knew them went from 66% with
  nothing, to 93% with what the first two stories give, to 100% with pins. At
  28 it was 98% with nothing, which leaves too little to think about.

**What bots couldn't say:** whether two sheets are confusing, and whether people
can predict what will carry. That needs players.

**Left out:** old doorways that show through the paper, in the first design.
They would have been a third thing to look for on a small screen, and were never
tested. One tray for both sheets wasn't tested either.

## The rules (7.2)

- **Two sheets of 5 by 6, 1937 under 1941.** The year at the top turns from one
  to the other, free, at any time. The sheet you aren't on shows faintly.
- **Shared:** coherence and slips. **Not shared:** cabinet, tray, cuts and
  pockets. Turning never changes what you hold.
- **24 coherence** to start, for two sheets, where one has 20.
- **Nothing goes down.** What you do on 1941 changes nothing on 1937.
- **Two things come up,** from the 1937 that stands *now*:

| | On 1937 | On 1941 |
|---|---|---|
| **Pipes** | under every Passage and Crossing, joined where two share a wall | rooms over one run share warmth and power, however far apart |
| **Hollows** | the cupboard in the Study's wall | a hollow in that wall, opened from the room on either side |

- **One new condition, steady.** A running Dynamo Room shakes the rooms it shares
  a wall with.

Before you lay a room on 1937, the words under the plan say what it will do above:
"Above, the Laboratory starts working", or which rooms its pipe runs under.

**One rule changed after the paper test.** In the draft a room that was warm
through a wall didn't warm the pipe under it, so the words "share warmth and
power" weren't quite true. Playing the story through in a test showed it. Now a
pipe doesn't ask how a room came by its warmth. By the bots the difference is
within chance, and the rule can be said in one sentence.

## Rooms and puzzles (7.3)

Eight kinds of room that couldn't be drafted before, all on the sheet of 1937, and
its own hall, Passages and Crossings:

| | | Cells | When laid |
|---|---|---|---|
| XI | Director's Study | 2 | |
| XXV | Old Kitchen | 2 | ◇3 |
| XXVI | Waiting Room | 2 | |
| XXVII | Library | 3 | a slip |
| XXVIII | Music Room | 2 | |
| XXIX | Telephone Room | 1 | |
| XXX | Boardroom | 4 | ◇4 |
| XXXI | Tracing Room | 2 | |

Seven puzzles, 17 papers, and the question of where the rooms of 1937 stood,
which has one answer. The third story follows from the second.

The ground is found when the second story ends. It takes nothing away from the
first two, and rooms of 1941 already in ink are in ink here too.

## What was checked

- `npm run check:palimpsest` covers both sheets: every reference, one answer to
  each deduction by trying them all, and a layout that can be paid for, for each
  puzzle.
- Unit tests: nothing done on 1941 changes anything on 1937, in 12 random
  expeditions; pipes, hollows and shaking; saving, reading back and replaying;
  and the third story played from its letter to its end.
- The bots ([BALANCE.md](BALANCE.md)): someone who only knows what pipes do powers
  the far Laboratory in 44% of expeditions, and always needs the older sheet. The
  longest errand in the story takes knowledge: 43% with what the first two
  stories gave, 90% with two rooms pinned.
- Every room of both sheets, in every state, on three sizes of screen, in both
  themes, and offline.

**Not checked: a real phone, and real players.** The roadmap's test for this
stage is that people can predict what will carry. Two questions for whoever
plays it:

1. Before you laid a Passage on 1937, could you say what it would do on 1941?
2. Did you ever forget which sheet you were on?

If the answers are no and yes, 1937 can still become a ground of its own, with
one sheet: its rooms, papers and most of its puzzles would survive.
