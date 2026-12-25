# K. An epilogue: the plan, and how far it is

> **No spoilers.** This says how much there is and how it was tested, not
> what it is. It's safe to read before you play. The workings are in
> [spoilers-epilogue.md](spoilers-epilogue.md), which gives away the ending of
> the game as well as the epilogue.

**It is released, all five layers of it** (1.48.0; decision D24). It was built behind a
switch in Settings, in 1.46.0 and 1.47.0, and the switch is gone. It's there for anybody
who has signed the last sheet. Unit tests and `npm run check:epilogue` check what is said
below. **That command prints answers.**

## What it's for

Harder than anything before it, and worth it. The game ends as it does now. A
player who stops there has missed nothing they were promised. One who thinks
"but what about…" is right, and there is something to find.

## Its shape

Five layers. Each is found by the player, and none is announced.

| | What the player does | Difficulty | New to the game |
|---|---|---|---|
| **1. Notice** | See that something doesn't add up | A moment's thought, or a week's | Nothing: what gives it away is mostly in the game already |
| **2. Work out** | Answer one question from all four grounds together | The hardest deduction in the game | A new way of drafting, with no cabinet and no luck |
| **3. Reach** | Make it stand, over several expeditions | Planning | Nine rooms and one more, and new uses for old ones |
| **4. Make** | One last sheet, harder than the first. It depends on what you did before, so no two players have the same | The hardest drafting in the game | A tenth room, partly of your own choosing |
| **5. Wonder** | One more thing, for whoever still isn't satisfied | One small act, if you see why | A closing of the circle |

About ten new rooms, 13 papers and three puzzles, and something new in thirteen rooms
you know. That is roughly the size of one of the four stories.

**The nine rooms are a different take on ones you know.** They aren't recoloured
copies: each has something of two rooms in it, and seeing which is part of the
puzzle.

## What stays as it is

- Nothing shows until the last sheet has been signed. Whoever has signed already
  can begin at once.
- No existing puzzle, clue, answer or paper changes. New lines are added beside old
  ones, never in their place.
- The ending stays the ending.
- Older saves and backups are read as they are. The first signed house is never
  overwritten by the second.
- Nothing needs the real date, outside knowledge or the other three games.

## What was tested

On the game's own rules, before any of it was built. Now that layers 1 to 3 are, unit
tests check them on the app's own files.

| Question | Result |
|---|---|
| **Do the grounds fit together as they are?** Nothing released may change | Yes, but not because of a hidden pattern: they agree about as often as chance would have it. What makes layer 2 work is a rule that the story already gives, which the released plans allow |
| **Does layer 2 have one answer?** | Yes, one. Every clue is needed, and each can be read in two places. Without its main rule there would be 6,603 |
| **Can layer 2 be reasoned out,** without guessing? | Yes. After what is plain, nine questions of the kind "what if this were so?" settle it, and none leads to a second |
| **Can layer 3 be paid for?** | Yes. A bot that knows what it wants reaches each part in one expedition: 11 of 12 parts always, the last in 82%, or always with one room pinned on each sheet |
| **Can layer 4 be done by everybody?** This was the biggest risk | Yes, and it's proved, not sampled. What a player did before can put the challenge in 17 different places, and there are three ways to choose the tenth room. **All 51 have a solution,** each laid room by room with the game's own rules. The cheapest found cost 24 to 33 coherence. The first sheet allows 34, which left the tightest with only 1 to spare, so the last sheet allows 36 |

What this can't say is whether it's any fun, or whether people will notice layer 1.

With layers 1 to 3 built, these are tested as well:

- **Nothing shows before the last sheet is signed,** even with a save that knows
  everything else there is to know.
- In layer 2, what isn't right is never accepted, and the game doesn't say what was wrong.
- Everything in every new room can be tapped, in every state, on three screen sizes. The
  rooms open offline. Layer 2 is played through in both themes.
- A backup carries it to another phone, and older ones still open.

And with layers 4 and 5:

- **A test plays the end of the epilogue for all 51 cases,** from the first signed sheet to
  the last small act, with the game's own rules and its own saves. In each, the first
  signed house is the same afterwards.
- **It is several times harder than the first sheet.** A bot that lays as it goes finishes
  the first about 1 time in 8, and this one about 1 time in 95. It fails for want of a
  layout, not of coherence: going from 34 to 36 made no difference to it. Of the three ways to
  choose the tenth room, one is clearly the hardest. A player can change that choice, or
  sign another first house, whenever they like.
- An expedition keeps the sheet that it set out on, whatever is chosen since, and nothing
  signed is lost.
- **The two endings were read together.** The second answers the first and takes nothing
  back from it, so it stays. That is one reading, by whoever wrote both; the owner's counts
  for more.

And for the release:

- **One player goes through all of it on one save,** on screen, on both phone sizes: from
  the first signature to the last page. Only the laying of rooms is skipped, which the
  unit tests cover. Until then each part had been tested from a save made for it.
- Straight after the signature, the game's first page says nothing of there being more.
- Every room in the game was drawn and measured again, in both themes: nothing wrong. The
  text on the new screens has enough contrast in both.

## Risks

| Risk | Response |
|---|---|
| Nobody notices layer 1 | At least four signs, in different rooms. The optional help letters can point to one. They never mention layer 5 |
| Layer 2 is a wall | Two sources for every clue. What is right is kept, so it can be done a piece at a time |
| Layer 4 is too tight | Tried in E3, and given 2 more coherence, so that at least 3 is left over in all 51 cases |
| Guessing beats thinking | One try an expedition, and the game doesn't say what was wrong. That's how the forms work now |
| A new way of drafting is one rule too many | It uses words the player has already read. If it confuses in a trial, it can fall back to the ordinary way |
| It weakens the ending | Read them together before release. If the epilogue isn't better than silence, leave it out |

## Stages

| Stage | What | Ends with |
|---|---|---|
| **E1. Paper** (done) | All clues and papers in words; the one answer, with every clue proved needed and doubled | A check that tries every arrangement |
| **E2. Layers 1 to 3** (done, 1.46.0) | The new way of drafting; nine rooms | Playable behind a Preview switch, off by default |
| **E3. Layers 4 and 5** (done, 1.47.0) | The last sheet, the tenth room, the second ending | The whole epilogue played by a test, for all 51 cases |
| **E4. Release** (done, 1.48.0) | Every room in every state, three screen sizes, both themes, offline; backups; documents | One release. Half a mystery is worse than none |

**Size:** E2 added 78 KB, more than the 60 to 70 expected for the whole epilogue: ten
drawings are 31, the words and the plan 22, the new screen and its rules 13, and changes
to files that were there 11. E3 added 32. **The files now come to just under the limit of
700 KB,** so anything more than a few words has to make room for itself, or needs the
limit raised.

## Decided

1. **When to release it.** The owner asked for all four stages on 25 December 2026. Waiting
   until they had played to the end was recommended at first. It was the wrong way round: a
   switch tells you that there's something to look for, so whether layer 1 is noticed
   without help can only be seen without one.
2. **How hidden layer 5 is.** Built as recommended: completely. No help letter, no mark, no
   count of what is left.
