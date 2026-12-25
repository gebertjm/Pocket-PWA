# Spoilers: the solution to the slice

> **Stop here if you want to play this.** Everything below is the answer.

## 1. The true plan of 1941

Row 6 is north.

```
6  Rc  Rc  XII XII Dk
5  Rc  Rc  Pa  La  La
4  Fu  Cr  Pa  La  La
3  Fu  Dy  Pa  Re  Re
2  --  Dy  Pa  Re  Re
1  --  Lo  Ve  Dr  Dr
   A   B   C   D   E
```

A1 and A2 were the yard. Checked in the model: no misfits, the Laboratory is
powered, the Darkroom is dark, and every room can be reached.

## 2. The clues to the metapuzzle

The player must place four rooms: the north Passage, the Laboratory, the
Records Room and the Darkroom.

| Clue | Where | What it fixes | Answers left if removed |
|---|---|---|---|
| The stone drain, with floor tile round it | In the grass at E6; the Darkroom has the same drain | The Darkroom's cell | 1 (confirms only) |
| The Standing Door carries plate II, a Passage's | C5/C6 | The Passage's north door | 12 |
| "I step straight from my darkroom into the Laboratory with the plates still wet" | Ellery's letter, Records Room | Those two rooms share a door | 5 |
| "North front, Records to the Darkroom: ten paces" (the survey's scale: one bay, five paces) | Rounds log, Lodge drawer | Two empty bays between them on row 6 | 1 |
| Mr Hale's room has one door, and it's off the passage | Rounds log | No other room opens on those two bays | 1 |
| A dark window at the west end | The photograph of the north front | Records has a window at A6 | 1 |
| "No door of mine opens on a wall" | Draughtsman's rules, Drawing Office | No doors against the footprint's edge | 1 |
| "From the north passage, leave by the west door" | Fire notice, Passage | Which way the Passage faces | 1 |

The paper model had six clues, and trying every arrangement in the real game
found two that fitted: Records has windows, and nothing said which way it
faced. The photograph and one more sentence in the rounds log settle it, and
most clues now have a second source. `npm run check:palimpsest` prints this
table's last column.

Together they leave exactly one arrangement: Passage C4–C5 with its side door
to the west, Laboratory D4–E5, Darkroom E6 with its door south, Records A5–B6
with its door at B5 south.

The **visitors' brochure** is a red herring. Its plan is handsome, symmetrical
and wrong, and it breaks the draughtsman's rule about doors.

**The lacuna.** With all four standing true, C6–D6 is bounded on every side:
Records to the west, the Darkroom to the east, the Passage and Laboratory to
the south, the outer wall to the north. The draughtsman's maxim says it: *what
is bounded on every side by truth cannot be empty.* The room restores itself,
and the Standing Door opens on it.

**The other gap.** The yard at A1–A2 is also bounded on every side: the Furnace
Room to the north, the Dynamo Room and Lodge to the east, and the outer wall.
The rule has to hold there too, or it is arbitrary. So when those three stand
true, the yard comes back: a small open space with a coal cart. It is optional,
and a player who finds it first has learned the rule before needing it.

**Only rooms without a plate come back.** A gap whose plate is still in the
cabinet stays bare, or players would get rooms free. The draughtsman's sixth
rule says as much: "If I have no plate for a gap, and everything round it is so,
then so is the gap."

**The numbers.** The register lists I to X and XIII. XI was the Director's
Study, taken down in 1940; asking for it returns "Withdrawn, 1940". XII
returns a blank slip on which the number itself has faded. The Darkroom is
XIII because XII already existed when it was added.

**The tools.** The Paperweight is in the Drawing Office, on the tracing linen.
The Chisel is in any Crossing, on the ledge of the bricked-up doorway.

## 3. The porter's keys

Furnace, Dynamo, Refectory, Laboratory, Darkroom, Records. Checked: one order
satisfies the card. The seventh hook was for XII.

**The place cards.** Sarr at the head; on the far side Ellery on the left and
Hale on the right; on the near side Fenn on the left and Wray on the right. The
napkin that was never unfolded is Hale's, and gives his place: with the
kitchen's list alone, two seatings would fit.

## 4. The older sheet

On the table in the twelfth room lies the 1937 sheet, with one plate: the
Director's Study, two cells tall, with a cupboard in the west wall of its
northern cell. Sarr wrote: *"They built the Laboratory over my study. I used to
hear Casimir in the passage through the back of the cupboard."* So the study
lay within D4–E5 with the cupboard against the Passage. Only D4–D5 fits. The
cupboard comes up through the paper as a hiding place in the Laboratory's west
wall. In it is the last document. The board shows the study's plate over the
rooms of 1941 standing on this expedition, and says only that it "stays pencil"
when it's wrong. Once laid it stays, and the cupboard is there in any later
expedition whose Laboratory stands true.

## 5. The entry

| Blank | Answer | Evidence |
|---|---|---|
| Who was in the room | **Lucan Hale** | The photograph shows one lit window and a figure where there should be blank wall; the meal list sends his supper to XII; his place card is the unused one |
| Who struck it out | **Lucan Hale** | The struck line glows violet under the lamp; the stores ledger issues violet ink to him alone; the survey was signed out to him that afternoon |
| When | **2 March 1941** | The plate book has three plates of the north front: one under snow, one in the thaw with every window dark, and one on 2 March at dusk. Only the last fits, and set beside it the photograph gives the hour, ten to six. Fenn's round at ten that night records ten paces of plain wall |

**The twist** is that the same name goes in both blanks, and that the date is
the day *before* the Institute vanished. Players will suspect Wray, who drew
the plans. His register is in black ink, and he was away until the 4th.

**The last document** is Hale's note to Sarr. He had found that the building
followed its plan. He tested it on the only room he had a right to, from the
inside, and asked that nobody draw it back until they knew what he had
learned.

**The larger question.** Hale struck out one room on 2 March. On 3 March the
whole Institute was gone, and on the survey none of the other lines are
struck. So something else took the rest.

**The form.** It appears under the Vestibule's door once the struck line has
been read under the lamp and the twelfth room has stood. When it is right, the
line on the survey is back in black, the twelfth room stands at every start
(free, and not a pin), and there is a coat on the hooks with snow on it that
doesn't melt. The Trustees' reply gives the larger question below.

## 6. People (draft names)

| Name | Role | Pronouns |
|---|---|---|
| Dr Ottoline Sarr | Director | she |
| Casimir Wray | Draughtsman | he |
| Dr Maud Ellery | Photographic chemist | she |
| Tobias Fenn | Night porter | he |
| Lucan Hale | Researcher, the twelfth room | he |
