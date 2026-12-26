# The Palimpsest: planning documents

**Status: stage 8 is done, and with it the plan.** Gates 1 to 3 passed. What is
left is the owner's: the five questions in the
[slice document](5-vertical-slice.md#10-how-well-know), and two each in
[9-act-two.md](9-act-two.md) and [10-act-three.md](10-act-three.md). The
owner approved the look and the names that day. 1.30.0 has the five rooms you
can enter and 1.31.0 the journal, and 1.32.0 ink and pins. 1.33.0 has the first
puzzle and the way to make more, 1.34.0 four puzzles and two more
rooms, and 1.35.0 the last three rooms, two tools and the register. Stage 4
ends the first story: 1.36.0 has the Trestle and the last clues, 1.37.0 the
last room, 1.38.0 a beginning and an ending, and 1.39.0 brings it
out of Preview and into backups. It is in the Play tab. Stage 5 makes room
to grow: updates that download only what changed (1.40.0), and
`npm run room` for making rooms (1.41.0). Stage 6 is new content: a second
ground with eleven rooms and a second story in 1.42.0, and two more tools in 1.43.0
([8-act-one.md](8-act-one.md)). Stage 7 is the sheet of 1937, drafted under that
of 1941 (1.44.0; [9-act-two.md](9-act-two.md)). Stage 8 is the sheet of 1924 and the
end (1.45.0; [10-act-three.md](10-act-three.md)). The
epilogue came out in 1.48.0 ([11-epilogue.md](11-epilogue.md)). A second way through has
its first building behind a Preview switch ([12-bare-ground.md](12-bare-ground.md)). [BALANCE.md](BALANCE.md) has what
the bots found.

On 2026-12-25 the owner accepted
the four recommendations needed before stage 1 (the drafting system,
`localStorage`, a list of games in the Play tab, and a Preview switch).
[7-decisions-and-risks.md](7-decisions-and-risks.md) lists what is decided and
what is open.

> **Spoilers.** You will probably want to play this. Documents 2, 4 and 5
> explain hidden rules that a player is meant to find. The solution, the
> clues that prove it and the ending are only in
> [spoilers-slice.md](spoilers-slice.md). You can approve the plan without
> opening that file.

| Document | What it covers | Spoilers |
|---|---|---|
| [1-assessment.md](1-assessment.md) | The app today: what can be reused, limits, risks | None |
| [2-game-design.md](2-game-design.md) | Rules, resources, layers, puzzles, progression | Hidden rules |
| [3-technical-design.md](3-technical-design.md) | Code structure, data, saves, authoring, testing | Hidden rules, lightly |
| [4-example-expedition.md](4-example-expedition.md) | One full expedition, played through the rules | One small discovery |
| [5-vertical-slice.md](5-vertical-slice.md) | The first release: rooms, puzzles, what is left out | Puzzle structure |
| [6-roadmap.md](6-roadmap.md) | Stages, tests, acceptance criteria | None |
| [7-decisions-and-risks.md](7-decisions-and-risks.md) | Open decisions, risks, assumptions | Light |
| [8-act-one.md](8-act-one.md) | Stage 6: the second ground, water and air | Light |
| [9-act-two.md](9-act-two.md) | Stage 7: two sheets, the paper test, what comes up | Light |
| [10-act-three.md](10-act-three.md) | Stage 8: the sheet of 1924, and the last one | Light |
| [11-epilogue.md](11-epilogue.md) | An epilogue: the plan, and how far it is | None |
| [12-bare-ground.md](12-bare-ground.md) | A second way through, the other way round: the plan, how it was tested, and how far it is | None |
| [BALANCE.md](BALANCE.md) | Generated: how the bots fare under the drafting rules | Hidden rules, marked |
| [spoilers-slice.md](spoilers-slice.md) | The true plan, the proof and the ending | **Everything** |
| [spoilers-act-one.md](spoilers-act-one.md) | The same for the second story | **Everything** |
| [spoilers-act-two.md](spoilers-act-two.md) | The same for the third | **Everything** |
| [spoilers-act-three.md](spoilers-act-three.md) | The same for the fourth, and the end | **Everything** |
| [spoilers-epilogue.md](spoilers-epilogue.md) | The epilogue's workings | **Everything** |
| [spoilers-bare-ground.md](spoilers-bare-ground.md) | Its answers, its story and its end | **Everything** |

## Summary

**The game.** You are a surveyor sent to an institute that isn't there any
more. All that is left is an empty footprint, a front door and a few things
still standing in the grass. Each expedition you draw rooms from a cabinet of
old plans and lay them on the footprint. While they stand, you can walk
through them, read what is in them and make them work.

**The central decision** is where to put a room. Rooms have real shapes, doors
and windows. A Furnace Room warms what it touches, the Dynamo Room needs that
warmth, the Laboratory needs the Dynamo Room's power, and the Darkroom fails
if light gets in. Everything competes for 30 cells and one budget.

**The deeper idea** is that the building really existed, so every room has one
right place. Nothing tells the player this. Working out where each room stood,
from documents and from the building itself, is the long game.

**Only two things are spent:** *coherence* (how much more you can lay) and
*requisition slips* (a way to ask for the room you want). Walking, reading and
thinking are free.

**Historical layers stay, but later and simpler.** The Present is the hub.
1941 is the first plan you draft. 1937 and 1924 lie beneath it, and only
lasting things (walls, pipes, hiding places, marks) come up through the paper.

## What the design was tested with

A small throwaway model of the drafting rules, with simple bots, on 120 to 200 seeded
expeditions for most cases. It isn't in the repository. It shows whether the
rules have room for skill and where they jam. **It can't show whether the game
is fun.** Stage 1 of the roadmap exists to find that out before any story,
art or puzzles are made.

What it changed in the design:

- A rule that refunded the cost of correctly placed rooms was dropped. A
  player who knew the plan ended with more coherence than they began with, so
  nothing was scarce.
- A tray that keeps its plates until they are used was dropped. It halved the
  skilled bot's success (35% against 73–77%).
- A way out of dead ends was added (cutting a doorway).
- The claim that shaped rooms are more skilful than one-cell rooms was
  dropped: the skilled bot won equally often with both. Shapes are still
  recommended, for other reasons.

## Recommended first stage

**Stage 1, the drafting toy**: the rules engine, a plain drafting screen, and
expeditions that save and resume. No story and no finished art. It ends with
the owner playing it and deciding whether to go on. See
[6-roadmap.md](6-roadmap.md).
