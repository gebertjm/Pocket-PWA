# E. Vertical slice: "The twelfth room"

> **Spoilers:** rooms, puzzle structure and the hidden rule. Answers are in
> [spoilers-slice.md](spoilers-slice.md).

## 1. What it is for

To find out whether drafting, conditions and deduction are enjoyable together,
before making more content. It is a complete small game: a beginning, one
mystery and an ending. Target length is 2 to 4 hours over 8 to 14
expeditions *(first guess)*.

## 2. Beginning

A letter from the Trustees explains the job in under 100 words. The player
stands on the bare footprint. Only the Vestibule is there, drawn in ink.
Three things have survived in the grass and can be examined from the start:

- a **chimney** at A3;
- a **stone drain** at E6;
- the **Standing Door**, upright in its frame between C5 and C6, with nothing
  on either side.

The first expedition uses a fixed, tested seed. The game explains only how to
lay a plate, turn it and leave. The Standing Door is the first goal the player
will set for themselves. It is reachable in the first expedition (in 3 lays by
a bot that aims for it), and it opens on open air.

## 3. Rooms

| No. | Room | Cells | Doors | Copies | What it does | What is in it |
|---|---|---|---|---|---|---|
| I | Vestibule | 1 | 3 | fixed | Start | The commission, the 1941 survey, a visitors' brochure |
| II | Passage | 2 | 3 | 4 | Carries warmth and power | A fire notice, wear on the floor |
| III | Crossing | 1 | 4 | 3 | Carries warmth and power | Number plates over the doors |
| IV | Furnace Room | 2 | 2 | 1 | Makes warmth | The stoker's card (how warmth travels) |
| V | Dynamo Room | 2 | 3 | 1 | Needs warmth, makes power | The switchboard |
| VI | Porter's Lodge | 1 | 2 | 1 | +1 slip | The key board, the locked drawer |
| VII | Refectory | 4 | 3 | 1 | +5 coherence | Place cards, the kitchen's meal list |
| VIII | Records Room | 4 | 1 | 1 | +1 slip | The photographic plate book, the stores ledger, a letter |
| IX | Drawing Office | 2 | 2 | 1 | Fourth tray plate while daylit | The register of plates, the draughtsman's rules |
| X | Laboratory | 4 | 2 | 1 | Needs power | The bench lamp, a drying rack with a glass negative |
| XIII | Darkroom | 1 | 1 | 1 | Needs dark | Developing trays |
| – | The twelfth room | 2 | 1 | none | Can't be drafted | The end of the slice |
| – | A 1937 plate | 2 | 1 | none | Used once, inside the twelfth room | A wall cupboard |

15 plates in the cabinet, 10 kinds. Twelve kinds stand on the 1941 sheet and
one belongs to 1937.

## 4. Mechanics included

Shaped plates, turning, misfits; coherence and slips; the tray and cabinet;
warmth, power, daylight and dark; free tray change, cutting a doorway; true
places, attesting and two pins; the lacuna rule; four pockets; two tools
(Paperweight, Chisel), one carried at a time; the journal with notes, links,
questions, plan archive and Trestle; the summary; suspend and resume; backup.

## 5. Puzzles

| # | Puzzle | Kind | Needs | Gives |
|---|---|---|---|---|
| 1 | Starting the dynamo: three switches, in the order the card implies | Local | A warm Dynamo Room | Starts by itself from then on |
| 2 | The porter's keys | Local | Knowing rooms by outline | The Rounds Log |
| 3 | The place cards: who sits where, and who doesn't | Local | The meal list | Who worked there; one absence |
| 4 | Plate numbers | Distributed | The register | Any plate, by slip |
| 5 | Dating the photograph | Distributed | The photograph, the plate book | A date and an hour |
| 6 | Light on the survey | Architectural | A powered Laboratory | The struck line |
| 7 | The plate in the dark | Architectural | The negative, a dark Darkroom | The photograph |
| 8 | Pencil and ink | Hidden system | Notice it | Pins, permanence |
| 9 | What is bounded on every side | Hidden system | The draughtsman's rules | The lacuna rule |
| 10 | The older sheet | Historical | The twelfth room | The last document |
| 11 | Where four rooms stood | Meta | Clues from six places | The twelfth room |

```
2 Rounds Log ───────────────┐
Records: a letter ──────────┤
Passage: fire notice ───────┼─► 11 four true rooms ─► the twelfth room ─► 10 ─► ending
IX: draughtsman's rules ─► 9┤                              ▲
Survivals in the grass ─────┘                              │
8 ink ─► pins ─────────────────────────────────────────────┘
1 ─► 6 struck line ─► "there was a room XII"
6 ─► negative ─► 7 photograph ─► 5 date ─────────────────────────► ending
3 place cards ───────────────────────────────────────────────────► ending
4 numbers: a shortcut for everything, needed by nothing
```

**Order is loose on purpose.** Puzzles 1 to 7 can be met in any order. Only 11
needs several others, and a player who somehow knows the answer may skip
straight to it without breaking anything.

**The metapuzzle has exactly one answer.** I checked this by trying all
27,661,824 ways the four rooms could stand against the six written and visible
clues. The game itself needed two more, and since 1.36.0 a check in the
repository tries every arrangement against all eight. One survives, and most
clues can be missed. They are listed in the spoiler file.

**It is achievable.** A bot that knew the answer could build the final layout
in 83% of expeditions with no pins and 99% with two, with about 11 of 20
coherence left over in the second case.

## 6. Ending

The final evidence lets the player complete the struck line of the survey:
who was in the room, who struck it out, and on what date. Names and dates come
from people and days the player has read about: 5 × 5 × 4 choices.

- One entry can be filed per expedition. If any part is wrong, the Trustees
  reply only that they can't accept it.
- When it is right, the line is restored in ink. The twelfth room becomes a
  permanent part of the Present, and the Vestibule changes.
- A last document answers the slice's question and raises a larger one. If
  nothing more is ever made, the story still ends here.

## 7. Where it plants more

Without depending on any later content: the numerals skip a number; one
register entry is marked as taken down in 1940; the Furnace Room's flue is
older than its walls; and the footprint is a little larger than the 1941
survey says.

## 8. Not in the slice

A draftable 1937 or 1924 sheet, floors, hauling, equipment beyond two tools,
trading or a shop, difficulty levels, sound, daily seeds, achievements,
animated scenes, and any procedural puzzle.

## 9. Size

| Item | Count |
|---|---|
| Room scenes | 13, and one small optional one |
| Documents and inscriptions | about 22, at most 120 words each |
| Photographs and drawings | 4 |
| Puzzles | 11 |
| Files and art | 400 KB at most |

## 10. How we'll know

The slice succeeds if, for the owner and ideally two or three other people:

1. After the first expedition they start a second without being asked.
2. They can say why they put a room where they did, more often than not.
3. They notice ink and form a theory about it with no prompt.
4. They reach the ending without outside help, and say it was fair.
5. They want to know what happens next.

If 1 or 2 fail, the core isn't good enough and more content won't fix it. If 3
or 4 fail, the clues need work. If only 5 fails, the story does.
