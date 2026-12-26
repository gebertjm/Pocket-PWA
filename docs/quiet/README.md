# Quiet Hours

**Status: phase 1, a preview, in 1.52.0.** 18 puzzles behind Settings →
Preview → Quiet Hours, off by default. No story and no sound yet. There are no
answers on this page.

A town clock strikes and can't be stopped. Some people are asleep and must hear
nothing; others are awake and must hear the hour. You can't silence the clock,
so you hang bells whose sound meets it and cancels it over the beds.

## Rules

- A town is 7 steps by 9. Sound covers a step in a tick, spreads in rings, and
  goes round walls.
- The clock strikes at tick 0. It is high and carries 6 steps.
- A bell hangs in one of the towers and rings 0 to 5 ticks after the clock, in
  half ticks. It carries 4.75 steps (4.25 where there are three). It is low, or
  high like the clock.
- A high sound and a low one that arrive within 0.3 of a tick of each other
  cancel. One sound cancels one other.
- Asleep: everything that arrives must cancel, or nothing arrive. Awake: at
  least one sound must be left.
- Two stars: solve it, and solve it on the first strike without a hint. Strikes
  are otherwise free. A star is never lost, and a solved puzzle can be played
  again for the second one.
- Three unsolved puzzles are always open.

## Decisions

- **Waves, not squares.** An early version moved sound a square at a time.
  It was easy to compute and hard to believe: rings came out as diamonds. Now
  `travel()` in `app/quiet/sound.js` times the wave to every eighth of a step,
  within 1.5% of a true circle (a unit test measures it).
- **The calm is drawn, and drawn from the same times that judge.** Orange is
  where the bell in your hand cancels something. It shows one bell, not the
  answer: whether two bells spoil each other's calm is for the player to find,
  by listening at a window.
- **The strip is both the instrument and the control.** At a window it shows
  when each sound arrives and what is left of them. Dragging along it makes the
  bell later. So looking closely and changing something are one gesture.
- **A tap goes to the nearest tower or house**, up to 0.85 of a step away,
  because on a small phone two 44px targets a step apart overlap. The buttons
  are still there for a keyboard and a screen reader.
- **A hint is one fact**: which tower, then when it rings. The first asks before it
  gives up the star.

## How a puzzle is made

`scripts/quiet/maker.mjs` makes towns at random, picks a plan, and adds houses
that fit it until no other plan does; then takes houses away for as long as that
stays true. It rates each by how much goes quiet, how many plans have only one
house wrong, and how many strikes somebody needs who never reasons and only
fiddles. The 18 were chosen from those by eye, and one was built by hand.

`npm run check:quiet`, and a unit test for each puzzle, prove that:

- exactly one plan solves it, out of 11 for the first and 39,930 for the last;
- no other plan comes near, even if sounds half a tick apart cancelled (but for
  the answer's own neighbours, half a tick out);
- it can't be solved with a bell left over.

Every sleeper lies within 0.12 of a tick of the middle of the calm, so nothing
rests on the last digit.

## What phase 1 is for

Whether 18 in a row stay interesting, and whether people use the strip. The list
says, once all are solved, how many fell on the first strike and in how many
puzzles a window was listened at. If it passes, phase 2 adds sound and a story.
