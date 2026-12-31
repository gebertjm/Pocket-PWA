# Stopover

**Status: released in 1.60.0, with four looks and sound.** It was a preview from 1.58.0,
and 1.59.0 added more habits, the atlas and the flock of the day. 1.61.0 added the tools
for working out a language: rules, pointing, and phrases side by side. 1.62.0 added
advanced flocks, for those who ask for them.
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
- **Pointing.** On two evenings of a stay you can point at something instead of writing
  an order, and choose any number and size. The flock says it their way, and it comes in
  the morning like an order. If they have no words for that many, that costs nothing.
- **The letter** has six lines. Pack one thing for each, changing them as you like
  until the crate is sealed. Then every line is marked and the dictionary opens
  beside your guesses.
- **The notebook** keeps everything heard, with what came of it. Tap a symbol to
  write down what it might mean. It never says whether a guess is right.
- **Their rules** are a page of the notebook: where each word goes and how they count.
  Pick a thing, a number and a size, and it shows how you'd say it by your own rules and
  guesses. A way of counting you haven't met is only “some other way”. At the end, each
  rule is marked beside the real habit.
- **Nearly the same.** A symbol's page sets phrases side by side that differ by that symbol
  alone, with what came of each.
- Nothing is lost for good. The next flock lands when you like, for ever.
- **The atlas** has every flock seen through: its dictionary, habits, letter, how it
  went the first time, and a code. The code brings the same flock again, on any phone.
- **The flock of the day** is the same for everybody. It starts once one flock has been
  seen through, and has a stall of its own, so the one on the roof waits. If it isn't
  finished by midnight it stays until another is met. There's no streak to lose.

Each day but the last brings one idea: things, then numbers, then four more things,
then sizes and refusals. The notebook offers only the words that could have come up
by then. "One" is there from the first day, though nobody says it yet, because
wondering whether a symbol means "want" or "one" is part of it.

## A flock

Sixteen words, and habits that decide how they go together:

- Whether "want", a number, a size and "not" each come before the thing or after it.
- How it counts: a word for each number; two said by saying the thing twice; three as
  "two one" and four as "two two"; or numbers that change with the thing.
- Whether "big" and "small", or "not", are marks on the thing instead of symbols of
  their own.

Where numbers change with the thing, two and three each have one word for some things
and another for the rest. The things are either food (seeds, crusts and berries) or
round (berries, buttons and caps). Nobody says one or four there, which keeps the
flock to sixteen words.

That is 160 grammars. No phrase means two things in any of them (a unit test tries
all of them). A flock also has one of three ways to write, one of four rows of
sounds, one of six paints and one of four shapes. Symbols that are only uprights or
only level lines are left out, because they look like numbers.

Two flocks in a row always differ in how they count, how they write, how they look and
in the place of at least one word. The first one ever has a word for each number, and the
second is plain too. After that each new flock brings a way of speaking that the player
hasn't met, for as long as there are any. The atlas counts them.

## Advanced flocks

Six more things a language can do, each with a switch on the first page, and all off to
begin with. Any mix of them will do. The switches are for the next flock, and "Meet one
now" brings one at once. Whatever is on is said when the flock lands or on the day it
starts, so the player always knows what to look for, though not how it's done.

- **Manners.** From the third day some birds speak politely, with one more word. They want
  the offer made politely too, and a plain-spoken bird doesn't like a fuss.
- **Two dialects.** From the second day some birds are from the shore, and wear a scarf.
  They have words of their own for three of the first four things, and either "want" or
  numbers go on the other side.
- **Yours and mine.** From the third day an offer comes from your shelf or from a box of
  theirs. "My" and "your" belong to whoever is speaking, so in an order "my" is the player's.
- **A liar.** From the second day the same three regulars come every day, with names. One of
  them never wants what it asks for, and is pleased with anything else.
- **Words that match.** Every thing has one of two endings, and "big" and "small" take the
  same one. The ending says nothing else. Wrong endings in an order are understood.
- **Words made of words.** Two of the later things have no word of their own, only two of
  the first four put together.

"Any" is still as good as it was: a bird that doesn't say whose doesn't mind. A bird that
lies or refuses is never polite, and never says whose. An advanced flock has up to 24
symbols, and no phrase in it means two things in one dialect. Pointing still brings the
flock's own way of saying a thing, never the shore's.

The notebook gains words for these, two more rules, and the regulars to accuse. The atlas
says which were on. An advanced flock's code has ten characters instead of eight.
The flock of the day is never an advanced one.

**They're proved another way** (`proof.js`). The careful player in `fair.js` lists every
language that could be spoken, and there are far too many here. This one keeps only as much
of a language as it has had to decide, and splits when a phrase could be read two ways. It
knows which of the six are on. Whichever of four ways its luck falls, it must end sure of
every word it heard and of every line of the letter. In 500 made with
`npm run check:stopover -- advanced`, none were turned away, and it pleased about 37 of 40
birds. **It misses nothing and forgets nothing, so that says only that these can be worked
out.** There's no notebook player for them, and nobody has measured how hard they are.

## People who speak that way

Each habit is told at the end with a real language that does the same (`kin.js`).
Swahili numbers after the thing, the Gumulgal counting words and the Italian endings were
looked up when it was written. The rest (Japanese, Spanish, Mandarin, Indonesian and
Turkish) are textbook examples that weren't looked up. Nor were the lines for advanced
flocks (Japanese, Swahili, Turkish, Spanish, German and English). No speaker of any of them has
checked these lines.

## Is a flock fair?

`app/stopover/fair.js` plays each flock's week before it lands, with two pretend
players who are told nothing the player isn't:

- **The careful one** keeps every language that still fits what it has seen. However
  its luck falls (12 weeks), it must end sure of every word and every line of the
  letter, having heard each word at least three times.
- **The one with a notebook** crosses off what each symbol can't be, as a person
  might. It must read five lines of six on average (6 weeks).

The notebook player takes every symbol to mean something else, until that can't be
right. Then it sees that there may be two words for a number, and reads its notes again.

`npm run check:stopover` tries a thousand more. When this was written, 43 in 2,800 were
turned away. With the rest the notebook player did this on average:

| Flocks | Lines, of 6 | Birds, of 40 |
| --- | --- | --- |
| A word for each number | 6.0 | 32.2 |
| Two is the thing said twice | 6.0 | 31.4 |
| Counting by adding | 6.0 | 29.8 |
| Numbers that change with the thing | 5.7 | 27.5 |
| Marks instead of words, whatever the count | 5.9 | 30.2 |

**These are pretend players.** They show that a flock can be
worked out, not that it's fun or how hard it is for a person.

## Decisions

- **Nobody says if a guess is right** until the crate is sealed. The birds and the
  morning crate are the only teachers.
- **The answer is a pose and a sentence.** The sentence is there for anybody who can't
  see the bird or has asked for less motion.
- **Pointing is twice a stay, not every evening.** It always tells you something, so
  without a limit nobody would write an order.
- **The notebook shows what your rules would say, not whether that's right.** Comparing it
  with a bird is the player's part.
- **No timer, no money and no upgrades.** The language is the game.
- **Counting by adding came forward from phase 3**, because the text test already
  had it and it's the most interesting of the three.
- **Numbers change with food or round things, not round and long ones.** The proposal
  said round and long, but a coiled string is neither at a glance. Whether something
  is food, or round, can be told by looking.
- **The notebook gives a mark a page of its own**, so it can be guessed at by itself.
  Tapping a symbol with a mark offers both. It doesn't say what kind of word a mark is.
- **The atlas keeps the first time**, because the second time you know the language.
- **Four looks, all kept.** Painted light, Poster print and Field notebook were drawn as
  samples to choose from, and the owner chose all of them. The flat one it had before is
  the fourth. Painted light comes first, because its goods are the easiest to tell apart.
- **Every symbol has a call.** With sound on, a bird sings its phrase, and the same
  symbol always has the same call in its flock. A call comes from the symbol's place in
  the flock's list, which is shuffled, so it says nothing about the meaning. Everything
  heard can also be read.

- **Advanced flocks are asked for, never sent.** Six things at once is a lot, and most
  people should meet a language that behaves first.
- **A liar is said to be there.** Without that, a bird that lies looks like a mistake in the
  player's notes, or in the game.
- **A stall's picture has names of its own** for its gradients and patterns. The first page
  stays in the document, and until 1.62.0 some evenings took its daytime sky.

## Files

All in `app/stopover/`: `tongue.js` (words, grammar, answers), `flock.js` (a flock
from a number), `fair.js`, `deep.js` (advanced flocks), `proof.js` (whether one can be worked
out), `week.js` (what has happened and what comes next),
`code.js`, `save.js`, `words.js` (everything it says), `song.js` (its sound), `pieces.js`,
`rules.js` (the player's rules), `kin.js`, `book.js`, `play.js` (the screens) and `main.js` (its page). How it's put together is in
[ARCHITECTURE.md](../ARCHITECTURE.md#stopover-since-1580).

The looks: `shapes.js` has the outlines and where things stand; `flat.js`, `print.js`,
`wash.js` and `light.js` each draw them their own way; `pen.js` makes the notebook's
shaky lines; `looks.js` lists them, and `looks.css` has their colours.
