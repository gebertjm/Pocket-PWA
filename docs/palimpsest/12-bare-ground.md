# L. Bare Ground: a second way through, the other way round

> **No spoilers.** This says how it would play and how it was tested. It gives no
> answers, and nothing of the story. Those are in
> [spoilers-bare-ground.md](spoilers-bare-ground.md), which also gives away the first game.

**Status: on paper only** (stage B1, decision D25). Nothing of it is in the app. The name is
a working title. `npm run check:bareground` and a unit test keep what is said below true.
**That command prints answers.**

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

## The rules on trial

1. **Lift any room that you can walk to,** if every other can still be walked to
   afterwards. A place without doors is stepped into over a wall, once there's bare ground
   beside it.
2. **Some rooms have a last job.** The room goes when the job can be done, and that depends
   on what is true of the room at that moment: heat, power, light and so on. These are the
   first game's own rules, unchanged. The room says what its job is, and why.
3. **Weather.** After each lift, every doorway that stands open on nothing counts one.
4. **Any lift can be taken back,** as often as you like. In the first game a lay can't be,
   because it shows you new plates. Here nothing is hidden, so there's nothing to protect.

**A card** has nine lines, all true, and room for five. Choose five that allow one order and
no other. If they allow more, the game shows one that you didn't mean, and leaves it on the
table for you to look at.

## What was tested

One building of 13 rooms, with six last jobs, and two cards. Only 821 positions can come
up, so the building was tried whole and not sampled. The players are simulated.

| Player | Empties the field | And within the weather allowed |
|---|---|---|
| Lifts anything it can | 0.8% | 0.2% |
| Always the cheapest lift | 0% | 0% |
| Breaks nothing that is still needed | 14% | 0.4% |
| Looks five lifts ahead | 0% | 0% |
| **Asks of each room: "could this one still go, one day?"** | **100%** | 2% |
| The same, and takes the cheapest lift | 100% | 34% |
| The same, and looks three lifts ahead | 100% | 100% |

**That is the result to hope for.** One line of thought, asked of one room at a time, always
works, so nobody has to guess. Luck, a simple habit and trying things out don't. Then the
weather is there for whoever wants to do it well: from 42 doorways for the best order to 71
for the worst, with 54 allowed.

| Question | Result |
|---|---|
| **Is it enough to play the first game backwards?** | No. With no last jobs, any order at all works. The jobs are the puzzle |
| **Will any jobs do?** | No. I tried 221,184 sets on this building. 126,072 can be done, and in six out of ten of those the habit of breaking nothing wins more than nine times in ten. Jobs have to be chosen by measuring |
| **Should a doorway be paid for once, or after every lift?** | After every lift. Paid once, every order costs exactly the same (15), and there's nothing to decide |
| **Is choosing clues a puzzle?** | Yes. Each card has one right choice in 126, and taking the strongest-looking lines each time gets both wrong |
| **Does being shown a wrong order help?** | Yes. A player who does no more than rule out what they've been shown needs about 18 tries on one card and 9 on the other. A guesser needs about 90 |
| **Can the other three buildings do this too?** | It seems so. Of 1,500 random sets of jobs for each, between 283 and 373 beat the habit, and every one of those can be reasoned out. One building has only three rooms that a job can matter to, so it will be a small one |
| **Can the game tell whether what you leave is enough?** | Yes, in 13 thousandths of a second here, where the first way of asking took up to 14 seconds |
| **Are there papers enough for the ending?** | **No.** Three of the first story's five are enough, and 3 of the 10 ways to choose three work. That's a guess and not an ending |

**What this corrects.** Before this test I said that random play finished the first building
3% of the time, which was true of the rules I had then and made them sound hard. With
those, somebody with the simple habit finished 53% of the time. The jobs above bring that to
14%.

**What it can't say** is whether it's any fun. No person has played it, and a simulated
player who asks the right question each time isn't a person who has to think of it.

## What follows from it

- **The weather should be a mark, not a wall.** Emptying the field always counts. Staying
  within the weather is for those who want it.
- **The first building teaches one thing at a time:** first walking, then jobs, then
  weather.
- **The end needs work before it can be built:** about ten papers to choose from, some of
  them true and no use. That's the first thing to do next.
- **Machines are the weak spot.** Only three take more than one move in the first game. Those
  three get a way to be shut down. The rest become last jobs.

## What stays as it is

- The first game, its endings, its saves and its backups. This keeps a record of its own.
- No room is drawn again. It uses the plans, drawings and rules that are there.
- No clocks, no dates, nothing outside the game, no luck.

## Risks

| Risk | Response |
|---|---|
| It's homework: all logic and no discovery | Something is found in taking a room away that couldn't be while it stood. If that can't be made good on paper, stop |
| A dead end shows long after the mistake | It does, by five or six lifts. Any lift can be taken back, and the game says which room can't go any more, once it's asked |
| Choosing clues feels like trying combinations | Show the wrong order. It turns "no" into something to think about |
| It takes away from the ending | It's offered as another way to play, not as what happened next. Read them together before release |
| It gives away the epilogue | It never mentions it |

## Stages

| Stage | What | Ends with |
|---|---|---|
| **B1. Paper: one building** (done) | The rules, one building, two cards | The tables above |
| **B2. Paper: all of it** | The end first; then the other three buildings, the rest of the cards, three machines, and every word | A check that all of it can be done, and reasoned out |
| **B3. One building to play** | The first building and its cards, behind a Preview switch | Somebody who has finished the first game plays it. Go on only if they want more |
| **B4. The rest, and release** | The other buildings and the end; every screen size, both themes, offline, backups | One release |

**Size:** the rules and words for one building come to about 9 KB as they stand. With a
screen, four buildings and an end I expect 40 to 60 KB, which is a guess. The game is
within 1 KB of its 700 KB limit, so B3 needs a higher one.

## To decide

1. **When to go on.** I recommend B2 now and B3 after the owner has played the first game to
   its end. Which puzzles were liked decides which are worth turning round, and only
   somebody who has solved them can say whether this is any good.
2. **Where the room comes from.** I recommend a limit of 800 KB. A separate download is more
   to go wrong when there's no connection, and an update already fetches only what changed.
3. **When it can be played.** I recommend from the first ending on, openly, as another way to
   play.
