# H. Act I complete: the second ground

> **Light spoilers:** that there is a second ground, what its rooms are called
> and what they need. The story and every answer are only in
> [spoilers-act-one.md](spoilers-act-one.md).

Stage 6. In 1.42.0: rooms (6.1) and the second mystery (6.2), released
together because neither makes sense alone.

## Why a second ground

The first footprint is full. Its rooms cover all 30 cells of the true plan, and
its puzzles, clues and ending rest on that. Eleven more plates in the same
cabinet would have made every tray worse and the finished story harder to
finish. So the new rooms stand on ground of their own, **the Annexe**, found
when the first story ends (decision D13).

- Same size, 5 by 6, and the same rules, costs and tools. A tool found on one
  works on both.
- A cabinet of its own: 17 plates to lay, and one room with no plate.
- You choose the ground before setting out. Each has its own plans, pins (two
  each) and Trestle. The journal is one.

## What is new to think about

Warmth and power don't come here. Two other conditions do:

| | Comes from | Travels by |
|---|---|---|
| **Water** | the Pump Room, once it runs | **walls** it shares; Passages and Crossings carry it on |
| **Air** | the Fan Room, always | **doors** that meet; Passages and Crossings carry it on |

A room may need water, or air, or to be **dry** or **still**, or two of those at
once. So for the first time a neighbour can do harm, and the pump that wakes
one room spoils another. The plan marks each, and says why in words before a lay,
as it does for warmth.

## Rooms

| | | Cells | Needs or gives |
|---|---|---|---|
| XIV | Gatehouse | 1 | always stands |
| XV | Pump Room | 2 | gives water, once running |
| XVI | Fan Room | 2 | gives air |
| XVII | Glasshouse | 4 | water |
| XVIII | Infirmary | 2 | ◇4 when laid |
| XIX | Rag Room | 2 | a slip when laid |
| XX | Drying Loft | 3 | air, and dry |
| XXI | Model Room | 4 | |
| XXII | Listening Room | 1 | still, and dry |
| XXIII | Size Kitchen | 2 | |
| XXIV | a room whose plate is lost | 2 | |

With the first ground that is **24 kinds of room**, the number planned.

## How much there is

The design named 24 rooms, 30 puzzles, 2 mysteries and 6 to 8 hours, as a
ceiling. There are 24 rooms, 2 mysteries, and 16 puzzles with a board or a
machine, plus the question on each ground of where its rooms stood. I stopped there: more would
have repeated a kind already used. **How long it takes is a guess until people
have played it.**

## Control over the cabinet (6.3)

Two more tools are found in the Annexe:

| Tool | What it does |
|---|---|
| **The stamp** | Withdraws a tray plate for the rest of the expedition, twice, free. The next plate takes its place at once |
| **The card index** | Shows the next three plates in the cabinet |

Once the second story is told, **two tools go with you** and not one. A third
taken up leaves the one held longest behind.

- The stamp is a choice about what you *don't* need, which nothing else asked
  for. It has a cost of its own: a withdrawn plate can't come back, by slip or
  otherwise, until the next expedition.
- The card index tells you whether to lay now or change the tray, and what a
  new tray would hold.
- Nothing needs either: every puzzle can be reached without a tool.
- By the bots, the first ground's hardest goal is met 76% of the time with no
  tool, 88% with the stamp, 89% with the card index and 96% with both. That is
  a lot, and it is meant as a reward: both are only found after the first story.

## What was checked

- `npm run check:palimpsest` covers both grounds: every reference, one answer
  to each deduction by trying them all, and a layout for each puzzle.
- One unit test plays the second story from its letter to its end.
- The bots (see [BALANCE.md](BALANCE.md)): someone who knows where rooms stood
  can build what any puzzle needs in one expedition, every time in 200 seeds.
- Every room, in every state, on three sizes of screen, and offline.

**Not checked:** a real phone, and real players. Bots can't say whether the
second story is clear or worth it.
