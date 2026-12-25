# B. Game design

> **Spoilers for hidden rules** in sections 6, 7 and 8. Solutions are only in
> [spoilers-slice.md](spoilers-slice.md).

Numbers marked *(tested)* come from the paper model described in the
[README](README.md). Numbers marked *(first guess)* have not been tested.

## 1. Premise

In 1924 the Institute for Material Memory was founded to study one idea: that
matter keeps traces of how it was once arranged. In March 1941 the building
was found to be gone. There was no rubble and no fire. The footprint was bare,
the front door stood locked, and a few things were left where they had been.

You are a surveyor. The Trustees have sent you with a cabinet of the
Institute's own plans, called **plates**. When you lay a plate on the
footprint, that room stands again for a while. That is how you investigate:
you put back pieces of the building, walk through them, and learn.

The first question is what happened. The better question, which the player
reaches alone, is why laying a plan works at all.

**Why this premise.** It makes the main mechanic the subject of the mystery.
Choosing rooms from a hand isn't a game convention placed on top of a story;
it is what the Institute was studying.

**How it differs from Blue Prince.** There is no house to inherit, no
fixed-length day, no step counter and no choice of three rooms at each door.
You lay shaped plans on open ground from any doorway. Rooms share heat, power
and light through their walls and doors. The long goal is to find where each
room really stood.

**Tone.** Quiet, dry and exact. Documents are short: a log line, a label, a
letter of at most 120 words. No voice-over and no cut-scenes.

**Look.** Pencil and ink on drafting paper in the light theme, white lines on
blueprint in the dark theme. Room scenes are flat, illustrated views with a
few things to touch. This mock-up is a test of size and layout, not final art:

![The drafting screen in light and dark themes at iPhone 15 size](drafting-mockup.png)

It fits an iPhone 15 in Safari (659px of height) without scrolling, with cells
64px wide and every button at least 44px tall.

## 2. The loops

**One lay (about 10 to 30 seconds).** Pick a doorway, pick a plate, turn it,
lay it. New plates arrive.

**One expedition (about 8 to 20 minutes, first guess).** Lay 8 to 10 rooms
*(tested)*. Walk through them at any time. Leave when you choose.

**The investigation (many expeditions).** Evidence, notes and solved puzzles
stay. You return with a better idea of what to build and where.

There is no real-time wait, daily limit or penalty for leaving. The next
expedition starts from the summary with one tap.

## 3. Drafting

### Options compared

| Approach | For | Against |
|---|---|---|
| Open a door, choose 1 of 3 rooms | Simple; well known | Too close to Blue Prince; you react instead of planning |
| Free placement anywhere | Most freedom | Rooms needn't connect; no reason to explore; too many options on a phone |
| Draw rooms by hand | Expressive | Fiddly by touch; hard to balance |
| One-cell cards on a grid | Easiest on a phone | More choices each turn (27 against 19, *tested*) that differ less; every room looks alike |
| **Shaped plates from a small tray, laid at any open doorway** | Plan ahead; shape matters; tap only | Turning needs a clear preview |

**Recommendation: the last one.** In the model, skilled bots powered the
Laboratory about equally often with shaped rooms (73%) and one-cell rooms
(75%), so I don't claim that shapes make the game more skilful. They are
recommended because they give fewer and clearer choices, make each room
recognisable at a glance, and allow the deduction in section 6. A one-cell
building has very little to deduce from.

### The rules

**The footprint** is 5 columns (A to E, west to east) by 6 rows (1 to 6, south
to north). The **Vestibule** always stands at C1. Its front door is on the
south.

**A plate** is one room: 1, 2 or 4 cells, with fixed doors and windows.

1. **Choose a doorway.** Any open doorway of any room you can reach will do,
   not only the last one.
2. **Choose a plate** from the tray (3 plates). It appears in place with one
   of its doors on that doorway.
3. **Turn** steps through the ways it fits. A plate can fit a doorway in as
   many ways as it has doors, so four at most. There is no dragging.
4. **Lay** it. The exact cost and effects are shown first. Laying can't be
   undone, because it reveals new plates.

**Cost** is one coherence per cell, plus one for each **misfit**:

- a door that opens on a wall or on the edge of the footprint;
- a window covered by another room.

Both rooms count: closing a neighbour's door is a misfit too.

*Tested:* with misfits free, 83% of the skilled bot's expeditions powered the
Laboratory but 13% ended with no open doorway. At one coherence it was 72%
and 3%, and at two, 57% and none. One is recommended.

**The tray remembers.** After you lay a plate, the leftmost plate left in the
tray goes back to the cabinet, the rest move left, and new plates fill the
right. So you can see which plate you're about to lose.

| Tray rule *(tested, 150 expeditions each)* | Laboratory powered | Lays that used a plate kept from before |
|---|---|---|
| All new each time | 77% | 0% |
| **Leftmost leaves (recommended)** | 73% | 27% |
| Plates stay until used | 35% | not counted |

The first two are too close to call on success. The recommended rule was
chosen because it lets you plan one step ahead.

**The cabinet** is finite and you can open it at any time to see what is left,
though not the order. The slice has 15 plates of 10 kinds.

### Avoiding dead ends

- The first tray always has a Passage or a Crossing.
- If nothing in the tray fits, changing it is free. Otherwise it costs 1.
- **Cut a doorway:** once per expedition, for 2 coherence, open a plain wall
  of a room you can reach onto an empty cell.
- You can always leave, and nothing learned is lost.

*Tested:* with these rules 1 to 3% of purposeful expeditions get stuck.

### Placement has consequences

One sentence covers most of it: **pipes and wires go through walls; light and
people go through doors.**

| Condition | Rule |
|---|---|
| **Warm** | The Furnace Room warms every room that shares a wall with it. Passages and Crossings carry warmth on to their own neighbours |
| **Powered** | The Dynamo Room works only when warm. It then powers rooms in the same way |
| **Daylit** | A room with a window that looks out on open ground. Light also spills through an open door into the next room, but no further |
| **Dark** | Not daylit, and no light spilling in |
| **Reachable** | You can walk there from the Vestibule through matching doors |

Later sheets add *wet*, *ventilated* and *guarded*. No more than one new
condition is added per act.

These are facts about the layout, never quantities to spend. The plan shows
them as small marks, and tapping a room says why ("Dark: its only door opens
on the Dynamo Room, which has no window").

## 4. Resources

### Options compared

| Candidate | Verdict |
|---|---|
| Stamina (steps) | **Rejected.** It taxes walking back to check something, which is thinking |
| Reconstruction stability | **Kept, as coherence.** One budget for "how much more can I build" |
| Electrical power | **Kept as a condition**, not a currency. As a currency it would copy coherence |
| Draft tokens | **Kept, as requisition slips.** They answer a different question: not how much, but which |

### Coherence

You start with 20. Laying, changing the tray and cutting a doorway spend it.
The Refectory gives 5. At zero nothing more can be laid, but everything
standing stays standing and usable until you leave.

*Tested:* the skilled bot powered the Laboratory in 53% of expeditions at 16
coherence, 72% at 20 and 78% at 24. A bot that ignores conditions managed 0
to 3% at all of them. So skill matters far more than budget. 20 leaves about 4
to spare, which is enough to change your mind once.

### Requisition slips

You start with 1. A slip adds a plate to the tray. It has two boxes to fill
in:

- **Department.** Draws the next plate of that kind: *Works* (Furnace,
  Dynamo), *House* (Lodge, Refectory), *Research* (Laboratory, Darkroom),
  *Archive* (Records, Drawing Office) or *Circulation* (Passage, Crossing).
- **Number.** Calls one exact plate. The box is there from the start, and
  nothing says what belongs in it. It always works, so a player who has
  learned the numbers can use them at once, even with a new save.

*Tested:* knowing the numbers raised the skilled bot's success from 72% to 93%
with the same starting resources. That is the kind of progress this game is
about.

### Everything else

- **Free:** walking, reading, examining, using machines, writing notes.
- **Pockets:** four small things found on this expedition. They're lost when
  you leave, unless they turned into evidence.
- **Hauling heavy objects** is left out of the slice. If a later act needs it,
  it should cost coherence and not bring in a third resource.

## 5. An expedition, start to end

1. **Set out.** Choose your tool and any rooms to pin (section 7).
2. **Draft and explore** in any order.
3. **Leave** from the menu at any time.
4. **Summary.** The finished plan, what was new, and nothing else. It doesn't
   say what you missed. The plan is kept in the journal's archive.

| Lost at the end | Kept for good |
|---|---|
| The layout, unless pinned | Evidence, photographs, notes |
| Coherence, slips, pocket items | Solved mechanisms |
| Machine states | Tools and pinning places |
| The order of the cabinet | What has been found to be true |

## 6. The hidden rule: true places

*The player isn't told this. Finding it is the main discovery of the slice.*

The Institute really stood here. So each room has one place, facing one way,
that is **true**. When a room is laid there, its pencil lines darken to ink. It
is now **attested**, for good.

- **The preview gives nothing away.** It shows the ordinary cost. Otherwise
  players could sweep a plate across the plan and read off the answers.
- **There is no refund.** An earlier draft returned the cost of a true lay. In
  the model, a player who knew the plan then finished with 21 of 20
  coherence, so nothing was scarce. The reward is permanence.
- **A true place can be a poor lay.** Misfits are counted against the rooms
  around it, which may be wrong themselves. The cheapest fit is not evidence.

**How a player finds it.** The Vestibule is drawn in ink from the first
minute; everything else is in pencil. In the model, 36% of a careless bot's
expeditions produced ink by accident, and 69% did within three. That leaves
almost a third with nothing after three tries. So after three expeditions
without ink, the next one's first tray always holds a Passage, whose true place
is one of the most natural first lays.

**The lacuna rule.** A gap enclosed on every side by true rooms is filled by
the room that stood there, even if its plate was lost. This is how a room
that isn't in the cabinet can be found. It is foreshadowed in writing and it
is the climax of the slice.

## 7. Progression

There are no levels, experience points or skill trees.

| Kind | What it is | In the slice |
|---|---|---|
| **Knowledge** | How conditions work, plate numbers, true places | The main kind |
| **Discovery** | Evidence in the journal; plates that join the cabinet | About 20 items |
| **Tools** | Take one per expedition (two later) | **Paperweight:** hold one plate in the tray. **Chisel:** cut a doorway for 1, twice. **Stamp:** withdraw a plate, twice. **Card index:** see the next three plates |
| **Infrastructure** | Attested rooms can be **pinned**: they stand at the start, free | Two pins. An attested Lodge gives a starting slip; an attested Refectory gives 2 coherence |

**Pins** are the main way to shape luck. *Tested:* a bot that knew the plan
built the slice's final layout in 83% of expeditions with no pins and 99% with
two. So nobody needs pins to finish, and nobody should fail through bad luck
once they know the answer.

**How a player influences the cabinet:** slips by department, slips by number,
the Paperweight, pins (a pinned plate leaves the cabinet, so the rest come up
sooner), and later, returning unwanted plates to the archive.

**Unseen rooms.** A one-of-a-kind room that hasn't appeared for two
expeditions moves to the top third of the cabinet.

## 8. Historical layers

### Is it worth keeping?

Yes, in a smaller form than the brief describes. The full idea (four periods,
all interacting) has three problems: four plans don't fit a phone, players
can't predict causes they can't see, and every room would need four versions.

| Option | Verdict |
|---|---|
| Four plans, all draftable | Rejected: too much to hold in mind or to make |
| Periods as filters on one layout | Rejected: pretty, but no decisions |
| Free time travel with paradoxes | Rejected: rules become arbitrary |
| **Stacked sheets, two at a time, influence only upwards** | **Recommended** |

### The rules

1. **The Present is the hub.** It is what lasts between expeditions. It isn't
   a plan you draft: the ground is bare now.
2. **Three sheets can be drafted**, one per act: **1941** first, then **1937**
   beneath it, then **1924** beneath that. They line up cell for cell.
3. **Two sheets at most** are in play in one expedition. One button swaps
   them; the lower one shows faintly through the upper.
4. **Influence only goes forward in time.** What you lay in 1937 can change
   1941. Nothing in 1941 changes 1937.
5. **Only lasting things come through:** walls, pipes and wires, hiding
   places, and marks. People, light, papers and warmth do not.
6. **You can't change what happened.** You are reconstructing. A wrong guess
   lasts one expedition. Only true placements last.

Rule 4 means there can be no loops, for the player or the code: work out the
older sheet, then the newer one.

**Examples for later acts.** A water main drafted in 1937 still runs under the
1941 wing. A passage open in 1924 was bricked up by 1941, so its outline can
be found and cut. The same letter exists in two periods, and one has a line
missing.

**In the slice** there is a single taste of this: one 1937 plate, laid once,
near the end.

**Floors** would use the same stacked-sheet screen, so they should not arrive
in the same act as a new period. I suggest leaving them out until Act III and
deciding then.

## 9. Puzzles

### Rules for making them

- Made by hand. Chance only decides when you meet a piece, never what the
  answer is.
- Every rule a puzzle uses is seen working somewhere else first.
- Every key clue has two sources, or stays forever once read.
- Nothing can be used up, missed or broken for good.
- No quest log. The game never says "find three more letters".
- Wrong answers say only that something is wrong.
- No ciphers from outside the game, no sound-only or colour-only clues.

### The six kinds

| Kind | Example in this game | Slice | Full game (target) |
|---|---|---|---|
| Local | Hang the porter's keys in the order of his round | 3 | 40 |
| Distributed | A number learned in one room is used on a slip | 2 | 25 |
| Architectural | Get the Laboratory warm-to-powered, or the Darkroom dark | 2 | 15 |
| Historical | A cupboard laid in 1937 is a hiding place in 1941 | 1 | 10 |
| Hidden system | True places; the lacuna rule | 2 | 5 |
| Meta | Use the clues from everything to place the missing room | 1 | 4 |

### Three chains, from first sight to solution

**The porter's keys (local).** Six keys hang on the wrong hooks. Each key's
handle is cut in the shape of its room. A card in the porter's hand gives his
round: *boiler first; the dynamo straight after, before she cools; Records is
my last; the Doctor's Darkroom after her Laboratory; and I eat before I see to
either of the Doctor's rooms.* There is exactly one order. Solved, a drawer
opens for good. Along the way the player has learned to know each room by its
outline. A seventh hook has no key and no label, and it is worn bright.

**Plate numbers (distributed).** Slips have an unexplained *Number* box. Plates
carry a small Roman numeral in the corner. The Drawing Office keeps a register
that pairs the two. A player who sees it writes a number on a slip and gets the
exact plate. The register has gaps, and trying the missing numbers gives two
different answers.

**The plate in the dark (architectural).** The Laboratory has an exposed glass
negative. The Darkroom can develop it, but only while dark, so it matters which
room its one door opens on. The negative is a pocket item, so both rooms must
stand in the same expedition, and the photograph is then kept for good.

## 10. The journal

- **Evidence.** Each document, photograph and inscription, with its full text
  and where it was found.
- **Notes.** The player's own text, on any item or free-standing.
- **Links.** Draw a line between two items and name it. The game never
  suggests, checks or removes one.
- **Questions.** Pin a question to the top. The player writes it.
- **Plans.** Every past layout, to compare or pin up.
- **The Trestle.** A blank footprint where outlines of any room can be
  pencilled. It gives no feedback at all, and can be shown faintly under the
  live plan.

Search covers text the player has found. New items have a dot until opened.
The journal never sorts by relevance, because that would be a hint.

**If a player is stuck,** an optional setting, off by default, lets the
Trustees write a letter after three expeditions with nothing new. It names a
document worth rereading and doesn't say why.

## 11. Working on a phone

- Portrait, one hand, tap only. Double-tap is never needed.
- The plan, tray and buttons are on one screen with no scrolling.
- Every state has a shape or a word as well as a colour.
- Screen readers get the plan as a list of rooms and their doors, and laying
  works from that list too.
- Text at least 16px in documents, and it follows the phone's text size.
- Reduced motion turns the pencil-to-ink change into a simple swap.
- Close the app at any moment and return to the same state.

## 12. The full game, as a target

| | Slice | Act I complete | Full game |
|---|---|---|---|
| Room kinds | 13 | 24 | 58 |
| Sheets | 1941 and one 1937 plate | 1941 | 1941, 1937, 1924 |
| Puzzles | 11 | 30 | about 100 |
| Mysteries | 1 | 2 | 4 |
| Play time (first guess) | 2 to 4 hours | 6 to 8 | 20 to 40 |

The large numbers come from the brief. I would treat them as a ceiling. 58
rooms that each matter are better than 70 with fillers, and the slice should
decide whether any of this is worth making.
