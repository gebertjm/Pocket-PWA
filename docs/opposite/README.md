# Opposite Number

**Status: complete, in Settings → Preview since 1.72.0.** All 31 rooms are in, the first ending,
what's beyond it, and the real one. Afterwards the days go on, for finishing the house. Since
1.73.0 there's more to it than it says, and 1.74.0 added a good deal to that. Both endings can
be reached without any of it, and the game never mentions that it's there.

A tall, narrow house, five windows wide and nine floors high, and one exactly like it
across the square. You're an electrician, and you're there about the meter. Each door has a
brass dial, and the room behind it changes with the dial.

The owner plays this one without knowing what's coming. **Nothing about why the rooms
change, the house across the square, or what any evening asks for belongs here**, in an issue,
in a pull request or in chat. It's all in [spoilers.md](spoilers.md), which has to be read
before changing the story, and kept in step with it. `app/opposite/story.js`,
`words.js`, `bells.js`, `emblems.js`, `under.js`, `nights.js` and `threads.js` beside it, `tests/unit/opposite-days.test.js`,
`tests/unit/opposite-under.test.js`, `tests/unit/opposite-nights.test.js`, `tests/unit/opposite-threads.test.js`, `tests/e2e/opposite.spec.js`, `scripts/opposite/moments.js` and
`scripts/opposite/climber.mjs` give it away too.

## How a day goes

1. You begin in the front hall with 24 rooms' worth of daylight, a key and two fuses. Walking
   into a room takes one of daylight, whether it's new or you've been there before.
2. A door that hasn't been opened has three rooms on its dial. One of them never costs
   anything. The rest may take fuses. Higher up, more doors are locked and take a key.
3. What you go in by decides which ways on there are. The card at the door says what they are.
4. Each room has something to touch, a clock, a window and a lamp. Some give daylight, keys
   or fuses for the day.
5. Once a day a thin wall can be opened, to make a door where there isn't one.
6. Evening comes when you ask for it, or when the light goes and you've nothing left to do.
   The lamps you've lit are what shows from the square.
7. In the morning the rooms have all gone back. What you've been given and found stays.

The notebook has the map of today (tap a room to walk to it), last evening, and every paper.

## Where things are

| | |
|---|---|
| `deck.js`, `plan.js` | The rooms and the rules of a day. No screen in them |
| `story.js`, `words.js` | **Spoilers.** What's kept between days, and everything that's said |
| `bells.js`, `emblems.js`, `under.js`, `nights.js`, `threads.js` | **Spoilers.** What the game doesn't mention: its rules, its drawings and its shapes |
| `play.js`, `book.js` | What taps do, and the notebook |
| `shell.js`, `furniture.js`, `upstairs.js`, `pieces.js`, `sets.js`, `house.js`, `maker.js` | Shapes |
| `paint.js`, `shaders.js`, `stage.js`, `pace.js` | The picture |
| `sound.js` | Every sound, made as it's wanted |

## Rules for changing it

- Everything that matters can be seen. Sound adds to it, and nothing hangs on hearing or on
  colour alone.
- A game that was begun in an earlier version carries on in the next, wherever it had got to.
- Anything hidden can be worked out from at least three separate things in the house, is never
  in the way of either ending, and is never counted or hinted at by the game itself. Somebody
  who knows nothing plays it, from the screen alone, before it's released.
- With reduced motion on, every move of the camera is a cut through black, and the dial
  swaps the room at once.
- No libraries. The 3D is written by hand, and every texture, shape and sound is made on the
  phone. How it works is in [ARCHITECTURE.md](../ARCHITECTURE.md#opposite-number).

## Pictures without playing

`node scripts/opposite/look.mjs` draws named moments into `test-results/opposite/`, in a few
seconds. The moments are in `scripts/opposite/moments.js`. Look at them after changing
anything in `app/opposite/` that's drawn.

## Playing without a screen

`node scripts/opposite/bots.mjs` plays hundreds of days with a plan and without one, to show
how often a plan works out. `node scripts/opposite/climber.mjs` plays whole games to both
endings and says how many days they take. `tests/unit/opposite-days.test.js` does too.
