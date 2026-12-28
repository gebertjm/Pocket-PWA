# Stopover

**Status: a preview since 1.58.0 (phase 2). Turn it on in Settings → Preview.**
Nothing here is an answer: every flock is made on the phone, so there are none to
give away. The notes on habits below do say what kinds of language there are.

Birds from far away stop on a roof for five days. You keep a stall and don't share a
word with them. Work out their language by selling them things, order stock in it,
and at the end pack a crate from a letter that nobody is there to answer.

## Rules

- **A day** is eight birds. Each says one thing it wants, in symbols with their
  sounds. Put something on the tray and watch what the bird does. There are two tries
  for each bird, and then it flies on.
- **A bird answers with its body**: pleased, too few, too many, wrong size, wrong
  thing, or its back turned on the one thing it didn't want. A wrong thing says
  nothing about the number or the size.
- What a bird doesn't say doesn't matter: without a number one is enough, and without
  a size either will do.
- **An evening** follows each of the first four days. Order one line of stock in the
  flock's language, up to six symbols. What was said is what comes in the morning,
  whatever was meant, and nonsense brings nothing.
- **The letter** has six lines. Pack one thing for each, changing them as you like
  until the crate is sealed. Then every line is marked and the dictionary opens
  beside your guesses.
- **The notebook** keeps everything heard, with what came of it. Tap a symbol to
  write down what it might mean. It never says whether a guess is right.
- Nothing is lost for good. The next flock lands when you like, for ever.

Each day but the last brings one idea: things, then numbers, then four more things,
then sizes and refusals. The notebook offers only the words that could have come up
by then. "One" is there from the first day, though nobody says it yet, because
wondering whether a symbol means "want" or "one" is part of it.

## A flock

Sixteen words, and habits that decide how they go together:

- Whether "want", a number, a size and "not" each come before the thing or after it.
- How it counts: a word for each number; two said by saying the thing twice; or three
  as "two one" and four as "two two".

That is 48 grammars. No phrase means two things in any of them (a unit test tries
all of them). A flock also has one of three ways to write, one of four rows of
sounds, one of six paints and one of four shapes. Symbols that are only uprights or
only level lines are left out, because they look like numbers.

Two flocks in a row always differ in how they count, how they write, how they look and
in the place of at least one word. The first one ever has a word for each number.

## Is a flock fair?

`app/stopover/fair.js` plays each flock's week before it lands, with two pretend
players who are told nothing the player isn't:

- **The careful one** keeps every language that still fits what it has seen. However
  its luck falls (12 weeks), it must end sure of every word and every line of the
  letter, having heard each word at least three times.
- **The one with a notebook** crosses off what each symbol can't be, as a person
  might. It must read five lines of six on average (6 weeks).

`npm run check:stopover` tries a thousand more. When this was written, 5 in 3,000 were
turned away. With the rest the notebook player read 6.0 lines of 6 on average, and
sold to 31.5 birds of 40 where each number has a word, 30.7 where two is said twice
and 29.7 where they add. **These are pretend players.** They show that a flock can be
worked out, not that it's fun or how hard it is for a person.

## Decisions

- **Nobody says if a guess is right** until the crate is sealed. The birds and the
  morning crate are the only teachers.
- **The answer is a pose and a sentence.** The sentence is there for anybody who can't
  see the bird or has asked for less motion.
- **No timer, no money and no upgrades.** The language is the game.
- **Counting by adding came forward from phase 3**, because the text test already
  had it and it's the most interesting of the three.
- **One look, for now.** It was built without choosing between samples first. The
  finished look is phase 4's.

## Files

All in `app/stopover/`: `tongue.js` (words, grammar, answers), `flock.js` (a flock
from a number), `fair.js`, `week.js` (what has happened and what comes next),
`save.js`, `words.js` (everything it says), `art.js`, `pieces.js`, `book.js`,
`play.js` (the screens) and `main.js` (its page). How it's put together is in
[ARCHITECTURE.md](../ARCHITECTURE.md#stopover-a-preview-since-1580).

## What's next

3. **More habits**: joined words, counting by shape, an atlas of the flocks you've
   met, and a daily flock.
4. **Release**: the finished look, sound, and out of Preview.
5. **Later**: politeness, two dialects, yours and mine, and perhaps a liar.
