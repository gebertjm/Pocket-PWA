# Spoilers: Bare Ground

> **Stop here if you want to play this, or the first game.** The plan without
> spoilers is [12-bare-ground.md](12-bare-ground.md).

It's all in the game: the jobs, cards, shutdowns and words are data in
[`app/palimpsest/content/`](../../app/palimpsest/content/), the first building in `bare.js`,
the others in `bare-rest.js` and the end in `bare-end.js`. The rules of the end are in
[`app/palimpsest/engine/bare-end.js`](../../app/palimpsest/engine/bare-end.js).
`npm run check:bareground` prints the answers. Where this page and those files differ, the
files are right.

## 1. The first building: 1941

All thirteen rooms where they stood. The Vestibule stays.

| Room | Goes when it's | Because |
|---|---|---|
| Laboratory | powered | The purple lamp has to be run until it's cool |
| Records Room | powered | Somebody has to look along every shelf with the lamp on |
| Room XII | warm | The violet has to be poured back in its bottle, and won't pour cold |
| Refectory | cold | The tureen goes out by its handles |
| Furnace Room | steady | The fire is carried out on a shovel, and won't stay on one while the floor shakes |
| Porter's Lodge | steady | The keys come down once they've stopped swinging |

**How it's reasoned out.** In the first game the Furnace Room comes before the Dynamo Room.
Here it's the other way about: the dynamo shakes the furnace next door, so it has to go
first. Everything that needs power goes before that, and the Darkroom before the
Laboratory, which is the only way to it. With the dynamo gone the Furnace Room can only be
reached by the south Passage, the north Passage and the Crossing, so all three have to stay
until the fire is out. Lifting one of them too soon is what undoes the simulated player who
only takes care not to break anything: the south Passage in half of the dead ends, the
Crossing in a third. Room XII has to go while there's still a furnace, and the Refectory
once the warmth can't get to it.

**The best order,** 42 doorways: Darkroom, Laboratory, Records, XII, Dynamo, Furnace,
Crossing, north Passage, south Passage, Refectory, Lodge, Drawing Office, Yard.

## 2. The other three

**The Annexe.** The Drying Loft goes while it's aired and dry, so before the Fan Room and
while the Passage and the Crossing still carry the air. The Vat Room goes once it's dry, and
the Glasshouse while it's wet, so the pump comes between them. The Crossing by the gate
wants daylight and has no window, so it has to go while a lit room still opens on it: that's
what nearly every dead end comes down to. The Crossing at the north end wants the dark, for
a moth. The best order, 38: Infirmary, Model Room, Listening Room, Glasshouse, north
Crossing, Passage, Loft, Fan Room, Size Kitchen, middle Crossing, Pump Room, Vat Room, gate
Crossing, Rag Room.

**1937.** Everything waits for something else, which is what the house was like. The
Telephone Room goes while there's a Tracing Room to ring, the Library while there's a Study
to send a parcel to, and the Music Room while the Boardroom can hear it through the wall.
The Kitchen goes after the Boardroom, and the Waiting Room after the Study. Two rooms want
the dark. The best order, 61: Library, Music Room, Boardroom, Telephone Room, Kitchen, west
Crossing, Study, Tracing Room, north Passage, Waiting Room, south Passage, east Crossing,
middle Crossing.

**1924.** The Field Office goes cold, so after the Hearth Hall, and the Cart Shed goes after
the Field Office, because its things go on the cart. The Pantry goes after the Hearth Hall.
The Instrument Room wants the dark and the Passage wants light, and what undoes a careful
player is the Middle Room or the Hearth Hall going too soon. The best order, 41: Passage,
Parlour, Hearth Hall, Field Office, Pantry, Cart Shed, Drawing Floor, Instrument Room, Middle
Room, Crossing, the two gardens, Staircase, Clock Room.

**The machines.**

| Machine | Shut it by | What tempts |
|---|---|---|
| Dynamo | Lamps, field, main | Lamps, main, field: back the way it was started. With the lamps off she races, and the main can't be opened on that |
| Pump | Draw, main, prime, draw, main | Prime, which shuts all three at once |
| Fire | Rake, ash, damper | The damper first |

## 3. The cards

Each has one right five.

| Card | The five |
|---|---|
| The porter's keys | The furnace and the dynamo one after the other; the Laboratory in the second half; three between the furnace and the Darkroom; two between the furnace and the Laboratory; the Darkroom before Records |
| The place cards | Fenn and Mr Hale out of reach of each other; Mr Wray at the far end; Mr Wray beside Mr Hale; somebody at Mr Wray's right hand; somebody across from Dr Ellery |
| Size | The skins before the soap; alum first or last; the skins neither first nor last; vinegar and alum together; the water before the vinegar |
| The model | Fenn not in a room with one door; nor Miss Pell; Dr Ellery has a window; Fenn and Mr Wray not both here; Fenn further west than Miss Pell |
| The bells | The Music Room beside the Waiting Room; the Study to the right of the Music Room; the Waiting Room at an end; the Board to the left of the Library; the Music Room and the Board apart |
| The pegs | The chain and the staff apart; the pencil before the chain; the chain before the pen; two between the pencil and the staff; the level not at an end |

For the keys, the two threes and twos would do as well counted from the far end, and "the
second half" is what stops that. The line that tempts is "Nothing comes between supper and
the dynamo". The table is the same from both sides but for right and left, so one line about
a hand is needed. "The two doctors are side by side" tempts, and says nothing about which is
at the head.

## 4. The story

Each survey was made from the pulp of the one before. In 1941 that went wrong: the sheet was
washed with people still on it. **This is the same thing done properly.** The old houses are
still down there. Nobody lives in them now, and nobody has turned anything off. Mr Wray asks
for them to be taken down a room at a time, and asks one thing more: somebody will come after
us, so leave word. Not everything. Enough.

Each house has a letter from the one it belonged to, a line for every room as it goes, and one
paper that couldn't be got at while it stood:

- **1941:** a seventh rule of the drawing office, struck out twice, on what to leave out.
- **The Annexe:** Miss Pell's tin, with a button off every coat that ever came in the sack.
- **1937:** the music. The left hand is Mr Wray's. The right hand is in violet, upside down, put
  in from underneath. That's why they both hum it.
- **1924:** an envelope from Miss Lorne to whoever takes it down. "Leave the grass as you would
  like to find it. And if you can spare a word or two for whoever comes next, do."

It never mentions an eighth place, or the sheet of 1931. The check looks for both.

## 5. The end

**It's a copy.** Mr Wray has copied the player's house. Copying is all he ever did, and for once
he was asked to. The copy is what's taken down, so the house that was signed stays where it is,
with the kettle on, and the first game's ending is left alone. It copies `world.signed`, the
first house (the last one signed, until some of the copy is down). Somebody has written: they have a field, and some paper, and nobody to tell them
anything.

**Each of the seven sees their own room out.** What they asked for in the first game is still
so when they go, or it isn't, and there's a line for each. Mr Hale and Mr Wray asked for
daylight, which can only get better. Miss Lorne asked for a room behind each of her doors, and
now it's the other way about: she's glad if she's the last to go, with nobody behind any of
them. That's the thing the first game was about, seen to at last: nobody is left on the sheet.
At best 5 to 7 of them leave glad in the first houses, and 4 to 7 in the others. The table
isn't anybody's.

**Then the papers.** Each room left one: what is through each of its doors, a room or a wall or
grass. The grass is black where the fire was. The surveyor asks what is on this square, and
where this room is. When there's only one answer, it goes down. If nothing is certain, they
ask what would happen if it were there, and strike out what leaves another room with nowhere to
be. That's as deep as they think, and they never guess.

**Then a letter,** to whoever left these. "I've tried it with one fewer, whichever one, and it
can't be done", or else which paper they could have done without. "I haven't put anything back.
I think I'd sooner draw one of my own. May I keep the door?"

The player pulls the front door to, and it's locked, from this side. Two bays off, out of the
wind, somebody is putting up a tent. That is how Miss Lorne's field book begins. **It isn't said
that this is her field,** because her field book mentions no papers.
