# Last Ferry

**Status: a preview since 1.63.0**, behind Settings → Preview. It has the whole of a night,
the nightly crossing, codes and saves, and since 1.64.0 its three looks and its sound. The
estuary is still to come (see the end).

You run the last boat of the night. People queue on the quay, and you see only the outline
of whoever is next. Seat them well, and cast off before one too many.

## Rules

- **A night is three crossings**, on calm, choppy and rough water, with one crowd of 34
  between them. Whoever isn't taken on one boat is still waiting for the next.
- **The boat has fifteen seats**, three rows of five. Give each passenger a free seat. The
  sleeper needs two side by side.
- **Then choose**: cast off with the fares aboard, or wait for one more. You see whether the
  next is small, middling or big, and how many of each kind that could be are left. You
  never see who it is.
- **The boat leans** by each passenger's weight times how far they sit from the middle. An
  empty boat is safe up to 6, and one less for every 4 of weight aboard. Each step past
  that lets in a drop whenever somebody sits.
- **A wave** may come each time you wait: 1 in 12, then 1 in 8, then 1 in 5. It brings one
  drop, and one more for every 3 the boat leans.
- **Four drops lose the crossing** and every fare on it. The next boat starts dry.
- **From the eighth passenger on**, each adds 3 coins.
- A full boat, or one with no seat for whoever is next, casts off by itself.

Who | On the quay | Weight | Outline | Pays
--- | --- | --- | --- | ---
Clerk | 5 | 2 | middling | 2
Twin | 4 | 1 | small | 4 beside another twin, or else 1
Goose | 3 | 1 | small | 3, and nobody beside it pays except another goose
Fiddler | 3 | 2 | middling | 1 for each person beside them
Sleeper | 2 | 2 | big | 5, and takes two seats
Smuggler | 2 | 2 | middling | 6, or nothing with an inspector aboard
Inspector | 2 | 2 | middling | 2, and a goat put beside them doesn't fight
Gambler | 5 | 2 | middling | 1 for every gambler aboard, themselves too
Smith | 3 | 4 | big | 5
Goat | 5 | 1 | small | 4, but a second goat fights and brings 3 drops

“Beside” is left, right, in front or behind.

## Nights and fares

- **A night is a number**, with a code of six letters. The code brings the same passengers
  in the same order, and the same waves, on any phone.
- **Tonight's crossing** is the same for everybody. It has a boat of its own, so one you're
  already filling waits. If it isn't finished by midnight it stays until another is begun.
  There's no streak.
- **Fares are put by as each boat lands.** Each crossing of a night pays once, so sailing it
  again is for fun. They'll light the estuary's lamps. Until those come they add up.
- **At the end**, two pretend skippers have had the same night. The old hand weighs up every
  wait from what the player could know. Force of habit leaves with ten aboard, one sooner if
  the next is big, or with three drops in.

## Look and sound

The owner was shown three looks and three kinds of sound, and kept them all. Both are
chosen on the game's front page, for that device alone, and change nothing in the game.

- **Lamplight** (the first one you see): one lantern on dark water, and everybody lit from
  its side.
- **Paper**: cut-out figures on a cardboard boat, and paper waves that slide past each other.
- **Blue tiles**: every seat is a tile painted in blue, with orange kept for fares and
  warnings.

Each has an evening and an after dark, following the app's mode.

- **Everybody** (the first one you hear): a slow waltz in which each passenger has a part.
  The smith keeps the beat, the twins ring, the goose honks and the sleeper snores.
- **Fiddles**: the same tune, plucked, with a line for each fiddler aboard, up to three.
- **Just water**: no tune, only water, creaking wood, a foghorn and a buoy when it's rough.

With any of them, each passenger says something as they sit, and every drop is heard one by
one. It all follows the Sound switch that every game shares.

## Checks

`npm run check:ferry` plays 2,000 nights with both skippers. In 1.63.0:

Skipper | Coins a night | Boats lost | Passengers a night
--- | --- | --- | ---
The old hand | 84 | 7% | 24
Force of habit | 73 | 23% | 25

So judgement is worth about 11 coins a night, and a careless night still pays. Water comes
from all three causes, waves most of all. `tests/unit/ferry.test.js` holds both to a range.

## Still to come

- **The estuary**: a dark map with eight lamps to light with the fares. Each opens a landing,
  with new passengers, other waters and boats that are different, never better.
