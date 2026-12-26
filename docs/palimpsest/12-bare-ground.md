# L. Bare Ground: a second way through, the other way round

> **No spoilers.** This says how it would play and how it was tested. It gives no
> answers, and nothing of the story. Those are in
> [spoilers-bare-ground.md](spoilers-bare-ground.md), which also gives away the first game.

**Status: all of it can be played** (stages B1 to B4, decision D25), since 1.51.0. There's no
sign of it until the last sheet of the first game has been signed, and then it has a card of
its own on the game's page. No person has played it yet. `npm run check:bareground` and unit
tests keep what is said below true. **That command prints answers.**

## The idea

The first game starts with an empty field, and you put rooms back. This one starts with
the whole building standing and ends with an empty field. **There, you solve what somebody
left for you. Here, you choose what to leave for the next surveyor.**

| In the first game | Here |
|---|---|
| Lay rooms, to get further in | Lift rooms, and never leave one with no way in |
| Give a room what it needs | Do a room's last job while it can still be done |
| A misfit costs | A doorway open to the weather costs |
| Find an order from the clues | Know the order, and choose the few clues that leave no doubt |
| Find papers | Choose which to leave |
| Chance decides what the cabinet offers | No chance at all, and any lift can be taken back |

**It isn't a test of memory.** Whatever was found out the first time is on the screen when
it's needed.

## The rules

1. **Lift any room that you can walk to,** if every other can still be walked to
   afterwards. A place without doors is stepped into over a wall, once there's bare ground
   beside it.
2. **Some rooms have a last job.** The room goes when the job can be done. That depends on
   what is true of the room at that moment (heat, power, light and so on), or on whether
   another room still stands. These are the first game's own rules, unchanged. The room says
   what its job is, and why.
3. **Weather.** After each lift, every doorway that stands open on nothing counts one.
4. **Any lift can be taken back,** the last one first, as often as you like. In the first
   game a lay can't be, because it shows you new plates. Here nothing is hidden, so there's
   nothing to protect. (Rooms put back in any order at all would be a way round the jobs.)

**A card** has nine lines, all true, and room for five. Choose five that allow one order and
no other. If they allow more, the game shows one that you didn't mean, and leaves it on the
table for you to look at. Of all those it could show, it takes the one that agrees with most
of the nine lines, because that says most about which are needed.

**A machine** that took several moves to start takes several to shut down, and going back the
way it was started doesn't do. There are three. Its room goes when it's shut.

## What there is to do

| Part | Rooms | Last jobs | Cards | Machine |
|---|---|---|---|---|
| The house of 1941 | 13 | 6 | 2 | 1 |
| The Annexe | 14 | 5 | 2 | 1 |
| The house of 1937 | 13 | 7 | 1 | none |
| The house of 1924 | 14 | 5 | 1 | 1 |
| Your own house | 10 to 14 | none | none | none |

**The end is your own house,** the one that you designed and signed in the first game, so no
two players have quite the same one. Taking it down is easy, and always possible. The puzzle
comes after that. Each room leaves one paper, which says what was through its doors. **You
choose the few that somebody else would need to find where every room was.** Then you watch
the next surveyor try. They never guess. If they get stuck, you see how far they got and
which room they can't place, and can choose again.

You can use a house with doorways that you cut yourself. A paper says nothing of those, since
they aren't on any plate.

Nothing happens to the house that you signed. How that can be is in the story.

## What was tested

**The buildings.** Each has so few positions that it was tried whole and not sampled. The
players are simulated.

| Player | 1941 | Annexe | 1937 | 1924 |
|---|---|---|---|---|
| Lifts anything it can | 1.6% | 0.1% | 0.3% | 1.0% |
| Breaks nothing that is still needed | 13% | 20% | 4% | 1.4% |
| Looks five lifts ahead | 0% | 100% | 0% | 0% |
| **Asks of each room: "could this one still go, one day?"** | **100%** | **100%** | **100%** | **100%** |

That is how often each empties the field. The weather is a second matter:

| Doorways open to the weather | 1941 | Annexe | 1937 | 1924 |
|---|---|---|---|---|
| The best order to the worst | 42 to 71 | 38 to 80 | 61 to 89 | 41 to 78 |
| Allowed | 54 | 42 | 64 | 64 |
| Asks of each room, and lifts anything that's safe | 0.3% | 0.3% | 2% | 0.3% |
| The same, and takes the cheapest lift | 36% | 26% | 100% | 30% |
| The same, and looks three lifts ahead | 100% | 100% | 100% | 100% |

**That is the result to hope for.** One line of thought, asked of one room at a time, always
works, so nobody has to guess. Luck and a simple habit don't. The weather is there for
whoever wants to do it well.

**The Annexe is the soft spot.** Looking ahead is enough there, and a careful player who also
takes the cheapest lift gets through half the time. It comes second, where a rest does no
harm.

**The end.** I tried it on 113 houses: the 17 that the first game's own checks use, and 96
that a simulated player designed. Before release I tried 2,808 more, made from those by adding
rooms at random: it never failed, and the slowest took 0.2 seconds.

| Question | Result |
|---|---|
| Can the next surveyor always work it out? | Yes, from all the papers, in every house. For 4 of the 113 the grass has to show one or two more rooms than usual, and the game sees to that by itself |
| How many papers are needed? | Two in 10 houses, three in 65, four in 32, five in 6, out of 10 to 14 |
| Will any do? | No. With the fewest possible, picking blind works less than 2% of the time. There's room for one more than that, and then it's 7%, and 22% in the easiest house |
| How many tries does it take? | A player who only swaps a paper for one about the room that couldn't be placed needs about 16, or 9 with the one to spare. Somebody who thinks should need far fewer |
| Can it be done quickly enough? | Yes. (The game counts a little at a time, so the screen never waits for it.) Trying a set of papers takes up to 0.03 seconds here, and finding the fewest takes about 0.3 at worst. A phone may take five times as long |
| Is what the surveyor puts down always right? | Yes. A second program, which doesn't use the surveyor's reasoning, tried every arrangement of two small houses with every set of papers, and agreed each time |

**The rest.**

| Question | Result |
|---|---|
| **Is it enough to play the first game backwards?** | No. With no last jobs, any order at all works. The jobs are the puzzle |
| **Will any jobs do?** | No. I tried 221,184 sets on the house of 1941. 126,072 can be done, and in six out of ten of those the habit of breaking nothing wins more than nine times in ten. Jobs have to be chosen by measuring |
| **Should a doorway be paid for once, or after every lift?** | After every lift. Paid once, every order costs exactly the same (15), and there's nothing to decide |
| **Is choosing clues a puzzle?** | Yes. Each of the six cards has one right choice in 126, and taking the strongest-looking lines each time gets every one of them wrong |
| **Does being shown a wrong order help?** | Yes. A player who does no more than rule out what they've been shown needs between 7 and 14 tries, depending on the card. (It was 8 to 18 before the game chose which to show.) A guesser needs 80 to 100 |
| **Is the house of 1937 too small?** | It was, with heat and light alone: only three of its rooms could have a job that mattered. Letting a job depend on another room fixed that, and it's now the second hardest |
| **Can your own house have last jobs too?** | No. I tried a full set, and not one house could then be taken down. With the hardest left out, about half could. So nothing stops you there. How well it went is noted, as the weather is elsewhere |

**What this corrects.** In B1 I said that random play finished the first building 0.8% of the
time. That was a sample. Worked out exactly it's 1.6%. The Annexe, 1937 and 1924 were
expected to work from random sets of jobs, and they do with chosen ones. The ending that B1
tried, with papers from the first story, didn't have enough of them, and is gone.

**What it can't say** is whether it's any fun. No person has played it, and a simulated
player who asks the right question each time isn't a person who has to think of it.

## What follows from it

- **The weather is a mark, not a wall.** Emptying the field always counts.
- **The first building teaches one thing at a time:** first walking, then jobs, then
  weather.
- **The fewest papers is a mark too.** There's room for one more than the fewest, so nobody
  has to find the very best answer to see the end.
- **Something is found in every building** that couldn't be got at while it stood: a line
  when each room goes, and one paper in each.
- **The buildings come in order.** The next one opens once this one is down, and stays open.
  Cards can be written at any time, before or after. The end asks for all of them.
- **All the words are written:** the letters, the last jobs, the cards, what is found and
  the end.

## What stays as it is

- The first game, its endings, its saves and its backups. This keeps a record of its own.
- No room is drawn again. It uses the plans, drawings and rules that are there.
- No clocks, no dates, nothing outside the game, no luck.

## Risks

| Risk | Response |
|---|---|
| It's homework: all logic and no discovery | Something is found in taking a room away that couldn't be while it stood. The first building has it. If it doesn't read well to somebody who has finished the first game, stop |
| A dead end shows long after the mistake | It does, by six to eight lifts. Any lift can be taken back, and the game says which room can't go any more, once it's asked |
| Rebuilding the player's own house on screen is slow or hard to follow | One room at a time, in the order that the surveyor worked it out. It can be skipped |
| Choosing clues feels like trying combinations | Show the wrong order. It turns "no" into something to think about |
| It takes away from the ending | It's offered as another way to play, not as what happened next. Read them together before release |
| It gives away the epilogue | It never mentions it |

## Stages

| Stage | What | Ends with |
|---|---|---|
| **B1. Paper: one building** (done) | The rules, one building, two cards | The tables above |
| **B2. Paper: all of it** (done) | The end, the other three buildings, the rest of the cards, three machines, and every word | The tables above, and a check that all of it can be done, and reasoned out |
| **B3. One building to play** (built, 1.49.0; not yet played) | The first building and its cards, behind a Preview switch | Somebody who has finished the first game plays it. Go on only if they want more |
| **B4. The rest, and release** (done, 1.50.0 and 1.51.0; not yet played) | The other buildings, and then the end; every screen size, both themes, offline, backups | Two releases. The second takes it out of Preview |

**Size:** B3 came to 48 KB, and most of that is the rules and the screen, which the rest uses
too. The other three buildings came to 27 KB, and the end to 38 KB, more than the 20 to 25 KB
that I expected. Nothing in the game was unused, so the limit went from 800 to 820 KB, and
the game is at 812 KB. The next thing to be added will have to find its room first.

## Decided for B3 (26 December 2026)

1. **When to go on.** I had recommended waiting for the owner to finish the first game. The
   owner asked for the next phase before that, so it was built, and the switch does nothing
   until then. **B4 was asked for in the same way.** I had said it should wait, because
   whether this is any good is something that only a person who has solved the puzzles can
   say. That's still not known.
2. **Where the room comes from.** The limit went from 700 to 800 KB. A separate download is
   more to go wrong when there's no connection, and an update already fetches only what
   changed.
3. **When it can be played.** From the first ending on, openly, as another way to play.
