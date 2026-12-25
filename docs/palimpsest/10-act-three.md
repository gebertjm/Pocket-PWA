# J. The sheet of 1924, and the last one

> **Light spoilers:** that there are a fourth ground and a fifth, what their
> rooms are called, and what the last ground is for. The game says that much
> itself when each is found. The story and every answer are only in
> [spoilers-act-three.md](spoilers-act-three.md). To play it blind, stop here.

Stage 8, in 1.45.0. It ends the game.

## No floors (8.1)

Decision D9 is closed: floors are left out. A floor above would take the same
space on a phone as a sheet below, and ask the player to hold two plans in mind,
which the sheets do already. It would have needed new rules for stairs without
giving a new kind of choice. The house has one staircase, and a notice at the
foot of it.

## The rules of the fourth ground (8.2)

- **Two sheets again, 1924 under 1937,** with everything shared and not shared as
  on the third ground, and 25 coherence to start.
- **One new thing comes up: chimneys.** The Hearth Hall has a fire, and its
  chimney warms whatever stands over one of its corners on the sheet above.
- **One new condition: cold.** It is the opposite of warm, and needs no more
  than that.
- 1937's own rooms, bells, telephone and hands are here as they were left.

Ten kinds of room that couldn't be drafted before: the Hearth Hall, Parlour,
Drawing Floor, Field Office, Instruments, Pantry, Clock Room, Stair Hall and
Cart Shed, and one more. Six new puzzles and a form, 17 papers, and the question
of where the rooms of 1924 stood, which has one answer.

One errand reaches across the grounds. Each part of it is kept once it's done,
so it can be spread over as many expeditions as it takes.

## The rules of the last ground (8.3, 8.4)

- **One sheet, where nothing ever stood.** So whatever is laid is in ink at once.
  It shows in violet until it is signed.
- **There is nothing to find out,** and no wrong place. Seven people would each like
  something, and there is a list. Each line is a condition the player has met
  before.
- **34 coherence, four plates in the tray, three slips,** and one copy of every
  room.
- **A room can be rubbed out** for what its squares cost, less one. The plate
  goes back to the tray.
- **The end is a choice of when,** and it can be done again. The house as it was
  last signed is kept on the game's first screen.

### Why rubbing out was added

Bots showed the ending resting on the order of the cabinet. Everywhere else a bad
expedition costs nothing, since what was learned is kept. Here there is nothing
to learn, only a sheet to finish, so running out one room short would have
been bad luck at the worst moment. A bot that lays as it goes pleases everybody
in about one expedition in seven, with or without rubbing out. One with a house in
mind finishes it in about nine of ten ([BALANCE.md](BALANCE.md)). So the last
sheet asks for a plan, as it should, and the Trestle is there to make one for
nothing. There are many such houses: every one the bots drew up was different.

## Nothing can be lost for good

Checked for the whole game, since this is its end:

- Every ground stays open once it is found, and every puzzle is kept for good, or
  begins again with the next expedition.
- Nothing carried can be left where it can't be had again. A test tries it for
  the errand across the grounds, at every step.
- A test plays the fourth story from its letter to its end, and the last sheet
  from its letter to the signature. Together with those of stages 4, 6 and 7
  they cover all four stories.
- Signing changes nothing on any other ground.

## What was checked

- `npm run check:palimpsest` covers all five grounds: every reference, one answer
  to each deduction by trying them all, a layout that can be paid for, for each
  puzzle, and a house that pleases everybody.
- The bots: each half of the longest errand is done in every expedition by someone
  who knows the plans, and both at once in about three of five.
- Every room of both grounds, in every state, on three sizes of screen, in both
  themes, and offline. A backup carries the signed house, and one from before still
  opens.

**Not checked: a real phone, and real players.** Bots can't say whether the last
sheet feels like an ending or like work. Two questions for whoever plays it:

1. Was the list a pleasure to work out, or a chore?
2. Did you want to sign it, or to go on drawing?

## Size

The limit on the game's files is 600 KB now (D19); they come to about 590. The
other way, loading a ground's files only when it is found, would have broken the
promise that the app works offline once installed. An update still downloads only
the files that changed.
