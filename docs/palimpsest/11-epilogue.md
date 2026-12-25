# K. An epilogue: the plan

> **No spoilers.** This says how much there would be and how it was tested, not
> what it is. It's safe to read before you play. The workings are in
> [spoilers-epilogue.md](spoilers-epilogue.md), which gives away the ending of
> the game as well as the epilogue.

**Nothing is built yet.** The first stage, on paper, is done: every paper is written,
and what is said below of layers 2 and 4 is checked by `npm run check:epilogue` and a unit
test (decision D24). **That command prints answers.** Layer 3 was tried with a throwaway
script, and gets its test when it's built.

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
| **3. Reach** | Make it stand, over several expeditions | Planning | Nine rooms, and new uses for old ones |
| **4. Make** | One last sheet, harder than the first. It depends on what you did before, so no two players have the same | The hardest drafting in the game | A tenth room, partly of your own choosing |
| **5. Wonder** | One more thing, for whoever still isn't satisfied | One small act, if you see why | A closing of the circle |

About ten new rooms, 13 papers and three puzzles, and something new in five rooms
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

On the game's own rules. The app wasn't touched.

| Question | Result |
|---|---|
| **Do the grounds fit together as they are?** Nothing released may change | Yes, but not because of a hidden pattern: they agree about as often as chance would have it. What makes layer 2 work is a rule that the story already gives, which the released plans allow |
| **Does layer 2 have one answer?** | Yes, one. Every clue is needed, and each can be read in two places. Without its main rule there would be 6,603 |
| **Can layer 2 be reasoned out,** without guessing? | Yes. After what is plain, nine questions of the kind "what if this were so?" settle it, and none leads to a second |
| **Can layer 3 be paid for?** | Yes. A bot that knows what it wants reaches each part in one expedition: 11 of 12 parts always, the last in 82%, or always with one room pinned on each sheet |
| **Can layer 4 be done by everybody?** This was the biggest risk | Yes, and it's proved, not sampled. What a player did before can put the challenge in 17 different places, and there are three ways to choose the tenth room. **All 51 have a solution** within the 34 coherence, each laid room by room with the game's own rules. The cheapest found cost 24 to 33, so the tightest has only 1 to spare |

What this can't say is whether it's any fun, or whether people will notice layer 1.

## Risks

| Risk | Response |
|---|---|
| Nobody notices layer 1 | At least four signs, in different rooms. The optional help letters can point to one. They never mention layer 5 |
| Layer 2 is a wall | Two sources for every clue. What is right is kept, so it can be done a piece at a time |
| Layer 4 is too tight | In E3, try it with bots and with a little more coherence |
| Guessing beats thinking | One try an expedition, and the game doesn't say what was wrong. That's how the forms work now |
| A new way of drafting is one rule too many | It uses words the player has already read. If it confuses in a trial, it can fall back to the ordinary way |
| It weakens the ending | Read them together before release. If the epilogue isn't better than silence, leave it out |

## Stages

| Stage | What | Ends with |
|---|---|---|
| **E1. Paper** (done) | All clues and papers in words; the one answer, with every clue proved needed and doubled | A check that tries every arrangement |
| **E2. Layers 1 to 3** | The new way of drafting; nine rooms | Playable behind a Preview switch, off by default |
| **E3. Layers 4 and 5** | The last sheet, the tenth room, the second ending | The whole epilogue played by a test, for all 51 cases |
| **E4. Release** | Every room in every state, three screen sizes, both themes, offline; backups; documents | One release. Half a mystery is worse than none |

**Size:** about 60 to 70 KB more. The limit goes from 600 to 700 KB.

## To decide

1. **When to build the rest.** The owner asked for E1 on 25 December 2026. E2 is
   recommended after they have played to the end: if layer 1 is noticed without help,
   that is the best sign there could be.
2. **How hidden layer 5 is.** Recommended: completely. No help letter, no mark, no
   count of what is left.
