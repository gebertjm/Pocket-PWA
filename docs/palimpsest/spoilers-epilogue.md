# Spoilers: the epilogue

> **Stop here if you want to play this.** It gives away the end of the game and all
> of the epilogue. The plan without spoilers is [11-epilogue.md](11-epilogue.md).

**All five parts are built** (1.46.0 and 1.47.0), behind the Preview switch: the words are in
[`content/epilogue.js`](../../app/palimpsest/content/epilogue.js) and
[`content/middle-scenes.js`](../../app/palimpsest/content/middle-scenes.js), the plan in
[`content/middle.js`](../../app/palimpsest/content/middle.js), and the second house at the
end of [`content/index.js`](../../app/palimpsest/content/index.js). A check keeps the
plan, the clues and the houses true while the game changes. Where this page and those
files differ, the files are right.

## The idea

The fifth rule on the Drawing Floor says that no plan is finished while there's
anybody with nowhere to stand. Miss Lorne gave everybody a room and forgot herself.
The player then draws a house for seven people, signs it, and has done exactly the
same. **The eighth is the surveyor.**

And the house was drawn four times. The list under the model says so: 1924, 1931,
1937 and 1941. The cabinet has three fronts. Mr Wray's copy-book says that he drew the
sheet of 1931, and left the space in the middle off it. **Nobody has ever said what
else was on it.** The fourth ground is 1924 with 1937 laid straight on
top, so the player has already stood on both sides of it.

## 1. Notice: there are eight of us

Already in 1.45.0, and none of it explained:

- The kitchen list: "Soup, for seven. Under it: eight?"
- An armchair in the Parlour "fits you exactly". Of Miss Lorne's two cups, "one of
  them is for you". The coat on the hooks is yours.
- The top of the stairs of 1924 is "warm, as if somebody up there had their hand
  on it too".

New, once the sheet is signed, on the last ground: the Lodge's key board has an
**eighth hook with no key**. Its tag says XLII. Fenn looks at it, and at you, and
goes red. Every plate's number can be asked for on a slip, and the highest so far
is XLI. The slip for XLII comes back: *Drawn once, for the sheet of 1931, and pulped with
it. No name was ever entered.* There's an eighth chair at the table, an eighth nail for
a hat, and a resolution that somebody ask the Surveyor where they sleep.

## 2. Work out: the missing sheet

**The way in is the Staircase.** It has gone up to a ceiling since 1924, with
thirteen treads. When it stands in ink with the Old Kitchen of 1937 in ink over it,
there are fourteen. The year at the top then has a middle stop: 1924, **1931**, 1937.

**There are no plates.** All were pulped. There is a pencil, and Mr Wray's key to
the sheet: every name, and how many squares each took. You pencil the rooms in
yourself, for nothing, as Miss Lorne did: "I pencilled a hall behind the door. Then
I went to bed. 16 April. There is a hall behind the door."

**A pencilled room is there the next time you set out** if it is where it was, and
what stood under and over it was standing in ink when you left. So it's one try an
expedition, and nothing says what was wrong. That is rule 6 of the drawing office,
turned on its side: if everything round a gap is so, the gap is so too.

**Two rules give most of the plan.** "Copying is all I have ever done," says Mr Wray.
He copied 1924 to make 1931, and 1931 to make 1937. So:

1. Whatever is on both 1924 and 1937 was on 1931.
2. Nothing was on 1931 that is on neither.

The released plans allow it. Nineteen lines are on both, eight of them with the same
door in them (B1E, B2N, B2E, C1N, C1E, C2N, C2E, D2N), and so are five windows (B1,
D1, A4, D6, E6). **That is no more than chance would give** (about 21 lines and five
doors), so the epilogue mustn't claim that the copying shows in the plans by itself.
It has to be said, and Mr Wray has said it.

```
6  Sm  Sm  Ps  Co  Co      Sm Smoking Room     (Parlour)
5  Sm  Sm  Ps  Co  Co      Co Copying Room     (Drawing Floor, Tracing Room)
4  Re  Cm  **  Ap  Cd      Re Reading Room     (Hearth Hall, Library)
3  Re  Cm  **  Ap  Cd      Cm Committee Room   (Hearth Hall, Boardroom)
2  Re  Cr  Cr  Mo  Mo      Ap Apparatus Room   (Instruments, Study)
1  .   La  Ve  Ck  Ck      Cd Cold Store       (Pantry)
   A   B   C   D   E       Mo Motor House      (Cart Shed)
                           La Landing          (Staircase, Old Kitchen)
                           Ck Cloakroom        (Clock Room, Waiting Room)
```

A1 is garden. C3 to C4 is the gap.

All twelve rooms and nine clues, with the two rules, leave **one sheet**. Every clue is
needed, and each can be read in two places. `npm run check:epilogue` prints this:

| Clue | Sheets left without it |
|---|---|
| Rule 1: what is on both was on it | 612 |
| Rule 2: nothing was on it that is on neither | 28 |
| Neither rule | 6,603 |
| The stair comes up on the left of the hall | 114 |
| The Cloakroom is next to the hall | 8 |
| The Cold Store is round the Pantry's safe | 44 |
| The Motor House is on the east wall | 2 |
| The Smoking Room is on the west wall | 2 |
| The Passage runs up to the north wall | 44 |
| The two Crossings are side by side | 123 |
| The Committee Room shares a wall with the west one | 8 |
| Straight behind the east one there's no room | 42 |

**The first set of clues was wrong.** Written out in words, they left two sheets and
not one. They were also too strong: without the two rules only eight sheets were left,
so what should have been the heart of it hardly mattered. A search for the weakest set
that still leaves one gave these.

**It can be reasoned out.** Striking out what has nowhere to go settles three rooms.
After that nine questions of the kind "what if this went there?" settle the rest, and
none needs a second "what if" inside it. The Smoking Room can't be at A3 to B4; the
Reading Room can't be at D3 to D5; that settles most of the edges, and the Crossings
come last.

## 3. Reach

What has to stand, under and over, for each room, with the way there:

| Room | Squares, 1924 + 1937 | In one expedition | With a pin on each sheet |
|---|---|---|---|
| Landing | 1 + 2 | 100% | 100% |
| The two Crossings | 3 + 2, 1 + 1 | 100% | 100% |
| Cloakroom | 1 + 2 | 100% | 100% |
| Motor House | 3 + 6 | 100% | 100% |
| Cold Store | 5 + 6 | 100% | 100% |
| Reading Room | 7 + 5 | 100% | 100% |
| Committee Room | 7 + 7 | 100% | 100% |
| Apparatus Room | 5 + 11 | 100% | 100% |
| Smoking Room | 11 + 7 | 100% | 100% |
| Copying Room | 9 + 10 | 82% | 100% |
| Passage | 13 + 7 | 100% | 100% |

Bare ground over a room counts as nothing in the way: 1937 has none over A5, A6, B6
and C6. A good player should need four to six expeditions for all of it.

**The rooms are caught halfway.** The hearth has been bricked up to make a
wall for the Reading Room, and you can feel it's warm if the fire below is lit. The
Reading Room has three books. The Cloakroom has the clock's case, with coats in it.

**The gap closes by itself** when the Committee Room, the Apparatus Room, the Passage
and the Crossing round it are true. It is straight over Miss Lorne's room. There is
nothing in it but a chair and a card, in black:

> 1931. I left that space off, as I was sure I should. When I had finished there was
> still a space. It has a door on every side, and I can't find that I copied them from
> anything. I have drawn a chair in it. I didn't copy that either. I shall have to say
> that I did.

So Mr Wray did draw something of his own once, and hid it. The first ending already
says that he "has drawn a chair that he hadn't seen anywhere first". It isn't the first. Under the
card is the plate, XLII, with no name on it.

## 4. Make: the second house

**A house is always drawn on the one before it.** With that plate in the cabinet, the
last ground has a sheet beneath it: **the player's own first house**. What lasts comes
up from it as it always has: pipes under its Passages and Crossings, and the chimney of
its hearth.

There are eight people on the list now, and the table. The new line is in the player's
hand:

> The surveyor: a room with daylight, over the place where Miss Lorne's was.

Her room has to be in the middle of things, and daylight is at the edge, so the two
pull against each other. Where hers was depends on the player.

**The plate is chosen from three,** each of two squares, with different doors and
window. What stands in the room is chosen too: up to five things from the stories,
each there because of something the player did. A cress pot, number 20 in a frame, the
small key, a cup of broth without salt.

**Everybody can do it.** Nothing on the list asks for cold, so what comes up from
below can only help. Only the place matters. Four doors with a room behind each leave
her room 17 places. With each of the three plates, every one of them has a house that
works: 51 in all, in [`houses.mjs`](../../scripts/epilogue/houses.mjs), laid room by
room with the game's rules, over a first house that has her room there. A door at each
end costs ◇24 to ◇29. One door with light on two sides costs ◇24 to ◇32, and the window seat ◇25
to ◇33. These are the cheapest that a search found, and there may be cheaper. **The
window seat over C2 to C3 is the tightest.** The first sheet allows ◇34. This one allows
◇36, so that there is as much to spare with two more squares to lay.
A player who doesn't like their first house can sign another first, or go back to the
chair and choose another plate.

**It's hard for its layout, not its cost.** In a minute each, a bot that lays as it goes
finished the first house in 5 of 41 tries. It finished the second in 1 of 41 with light on
two sides, and in none of 29 (a door at each end) or 28 (the window seat). ◇34 or ◇36 made
no difference to it. A random search for whole layouts found the first in about 30 of 95
rounds, a door at each end in 3 of 43, light on two sides in 2 or 3 of 42, and the window
seat in 1 of 156.

Signing brings a second letter, in eight hands. The eighth is yours, and you don't
remember writing it. The game's first screen shows the two houses, one under the other.

## 5. Wonder: the door

In 1924 a front door stood in a field with nothing behind it. Nobody has asked whose
door it was. Everything else was drawn because of it.

After the second signing there's a pencil on the line in Miss Lorne's room, with a
label: *Found on the step, 14 April 1924. Not mine. To be returned.* It's the first of
her five pegs, and the one she drew the hall with.

The front door has a letter flap. It has been in the first page of the field book from
the start. **Post the pencil through it.** There's a small sound, a long way down.

On the fourth ground the field book then has one more page, before the one about the
hall:

> 14 April, later. Something has come through the letter flap, and landed on the step. I
> went round to see who was there. There isn't anybody. There isn't a there. It's a
> pencil. It's warm, and somebody has sharpened it with a knife, left-handed. Well. It
> would be rude not to try it.

It was the front door of the last house all the time. The first line was drawn with a
pencil from the last one, **sharpened by Mr Wray**, who has been left-handed since the
seating plan of the first story, and who thinks that he has only ever copied. The Listening Room's card has warned of this since the second
story: it "has once or twice played back something that hadn't been said yet".

Nothing marks this as done but that page, and that the door on the game's first
screen stands open.

## How it's built

In E2:

- `engine/middle.js`: a sheet that is pencilled, judged when an expedition ends, and
  that reads one sheet below and one above. `world.pencil` and `run.up`; backup version 32.
- The words and the plan moved from `scripts/epilogue/` to `app/palimpsest/content/`.

In E3:

- **The last ground has three variants, one for each plate** (`FAIR.over`), each with the
  first house beneath it. `over(ground, yours)` in `engine/grounds.js` picks one when an
  expedition starts, and only then: `run.yours` and `run.sheets.first` go with it, so
  signing another first house halfway changes nothing under the player's feet.
- `over: [plate, "middle"]` is the condition that names a place on the sheet beneath.
  `history.js` is still the only door between sheets, and nothing goes down through it. The
  pencil in the flap is a puzzle solved for good (`post`), not an exception to that.
- Saves: `world.yours` (the plate), `world.over` (the second house) and `world.things`
  (what stands in the room). The first house stays in `world.signed`. Backup version 33.
- The plate and the things are chosen in `ui/keep.js`. `scenes/yours.js` draws all three
  rooms.
