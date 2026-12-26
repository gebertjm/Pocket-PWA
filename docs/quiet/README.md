# Quiet Hours

**Status: phase 3, a preview, in 1.54.0.** 41 puzzles, three of them whole
nights, behind Settings → Preview → Quiet Hours, off by default. There are no
answers on this page, and nothing about where the story goes.
**`scripts/quiet/stray.mjs` gives that away**: Pocket's owner is playing blind,
so keep what's in it out of chat, docs, issues and pull requests.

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
- **A whole night** is three hours. The bells are hung once and stay; how late
  each rings is set for each hour. At each hour a person is asleep, awake or
  out, and somebody who is out doesn't matter. A strike goes through the hours
  and stops at the first that goes wrong.
- **People who only hear two sounds at once** (`two` in `people.js`, ×2 on their
  house) need a pair of one voice, both high or both low, left within 0.3 of a
  tick of each other. The clock counts, so with a high bell it makes a pair. It's
  the same rule either way round: awake, they need such a pair, and asleep, only
  such a pair wakes them.
- **Snow** takes two ticks a step, so sound gets half as far through it, and
  often gets somewhere sooner by going round. The clock and towers stand clear
  of it.
- **Somebody on a walk** sets off as the clock strikes, half a step a tick along
  the dotted trail, and stops at its end. They hear each sound where it catches
  up with them. Awake or asleep, the usual rule holds.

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

- **Bells you can hear, and hear as the town does.** With no window chosen you
  hear the clock and every bell as it rings. At a window you hear only what
  gets there, when it gets there, and sounds that cancel are silent. So getting
  it right is a thing you can hear: it goes quiet. Nothing needs the sound; the
  strip shows the same.
- **The map is the list.** Each part of town is a chapter, and its roofs go dark
  as its puzzles are solved. The rest of Tolling is drawn from the start,
  dimmed. Places outside the streets are all drawn alike.
- **Slips are short and can be skipped.** One before a puzzle (260 characters at
  most), one line after it (120), both kept under "The winter so far". A slip
  names only people who are in that puzzle (a unit test checks).
- **Three looks, all of them for good.** Lamplight, Cut paper and Engraved,
  chosen on the map screen, each with its own light for each part of town. The
  plan was to keep one; the owner liked all three. So whatever is new has to be
  drawn in each, and all three say everything by shape as well as colour.
- **One new idea at a time.** A part of town brings in two at most. The first
  puzzle with a new idea has it alone and says what it is in a line or two (a
  unit test checks both). A later one only says something where the idea shows a
  new side, such as the clock being half of a pair.
- **What's new has to matter.** A walker is only used where the answer would be
  wrong if they stood still, and snow where it would be wrong without the snow.
  Heavy sleepers seldom settle a puzzle: what they add is a bed that may be left
  noisy.
- **Gold is the opposite of orange.** Orange is where the bell in your hand
  cancels a sound, and gold where it arrives together with another of its own
  voice. It's drawn only where somebody needs it, in stripes, so that the two
  aren't told apart by colour alone.

## Files

| In `app/quiet/` | |
| --- | --- |
| `sound.js` | the rules |
| `towns.js`, `people.js` | the puzzles and who lives in them |
| `story.js`, `tolling.js` | the slips and reports; the town map |
| `play.js`, `strip.js`, `paper.js` | a puzzle on the screen, its strip and its slip |
| `water.js`, `art.js`, `looks.js` | drawing the sound, the buildings, and the three looks |
| `ring.js` | the bells aloud |
| `main.js`, `hub.js` | the routes and the map screen |
| `save.js` | the save, the Preview switch and the look |

## How a puzzle is made

`scripts/quiet/maker.mjs` makes towns at random, picks a plan, and adds houses
that fit it until no other plan does; then takes houses away for as long as that
stays true. It rates each by how much goes quiet, how many plans have only one
house wrong, and how many strikes somebody needs who never reasons and only
fiddles. They were chosen from those by eye, and one was built by hand.
`scripts/quiet/night.mjs` makes whole nights.

`npm run check:quiet`, and a unit test for each puzzle, prove that:

- exactly one plan solves it, out of 11 for the first and 39,930 where there are
  three bells;
- no other plan comes near, even if sounds half a tick apart cancelled (but for
  the answer's own neighbours, half a tick out);
- none of those neighbours works either (for somebody walking away from a bell,
  half a tick can make no difference, and the maker turns such towns down);
- it can't be solved with a bell left over.

For a whole night, exactly one way to hang the bells serves all three hours, with
one timing for each; and each hour alone could be served by several, so no hour
gives the night away.

Every sleeper lies within 0.12 of a tick of the middle of the calm, and people who
need two sounds get theirs within 0.12 or have them more than half a tick apart, so
nothing rests on the last digit.

## What phase 3 is for

Whether the new ideas make sense without being explained twice. If one doesn't,
its first puzzle or its line of explanation is what to change. Phase 1 asked
whether the puzzles stay interesting; the map screen still says, once all are
solved, how many fell on the first strike and in how many a window was listened
at.
