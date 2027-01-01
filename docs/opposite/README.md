# Opposite Number

**Status: a look test, in Settings → Preview since 1.69.0.** There's nothing to solve in it
yet. It's there to find out whether the house is a good place to be before the game is built.

A tall, narrow house, five windows wide and nine floors high, and one exactly like it
across the square. You're there to get the lights on. Each door has a brass dial, and the
room behind it changes with the dial.

The owner plays this one without knowing what's coming. **Nothing about why the rooms
change, or the house across the square, belongs here**, in an issue, in a pull request or in
chat. When there's something to keep, it goes in a spoiler file of its own, as The
Palimpsest's does.

## What's in the test

1. A landing, in the late afternoon. Drag to look around, tap the floor to walk.
2. A green door with glass in it. Turn its dial and the room behind turns over: a study, a
   kitchen or a music room. The walls and floor are slats with three sides, and the
   furniture goes down through the floor and up again.
3. The room. Going in costs some of the day. There's one thing to touch in each, a window to
   look out of, and a lamp.
4. Lighting the lamp brings the evening. You're drawn back through the window until you see
   the whole house, made of the rooms you were in. Then the other house answers.
5. Four questions, and how many pictures a second the phone managed.

It keeps nothing but its switch (`pocket-opposite-preview-v1`), which isn't in backups.

## What it has to show

The next stage is only worth building if the answers are good:

- Did it feel like being there?
- Would you turn that dial again?
- How was the house from outside?
- Did it stutter or look wrong?

## Rules for what comes next

- Everything that matters can be seen. Sound adds to it, and nothing hangs on hearing or on
  colour alone.
- With reduced motion on, every move of the camera is a cut through black, and the dial
  swaps the room at once.
- No libraries. The 3D is written by hand, and every texture, shape and sound is made on the
  phone. How it works is in [ARCHITECTURE.md](../ARCHITECTURE.md#opposite-number).

## Pictures without playing

`node scripts/opposite/look.mjs` draws named moments into `test-results/opposite/`, in a few
seconds. The moments are in `scripts/opposite/moments.js`. Look at them after changing
anything in `app/opposite/` that's drawn.
