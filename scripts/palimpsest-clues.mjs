// SPOILERS. The written clues to puzzles solved by putting things in order, as
// tests on an arrangement, so that scripts/palimpsest-checks.mjs can try every
// arrangement and find that exactly one fits.
const at = (list, id) => list.indexOf(id);
// Round the table: 0 the head, 1 and 2 the far pair (left, right), 3 and 4 the
// near pair. People on the left face east, so their left hand is to the north.
const ACROSS = { 1: 2, 2: 1, 3: 4, 4: 3 };
const LEFT = { 0: 2, 1: 0, 2: 4, 3: 1, 4: null };

export const CLUES = {
  keys: [
    { text: "Boiler first", holds: (l) => at(l, "furnace") === 0 },
    { text: "The dynamo straight after", holds: (l) => at(l, "dynamo") === at(l, "furnace") + 1 },
    { text: "Records is my last", holds: (l) => at(l, "records") === l.length - 1 },
    { text: "The Darkroom after her Laboratory", holds: (l) => at(l, "darkroom") > at(l, "laboratory") },
    { text: "I eat before I see to either of the Doctor's rooms", holds: (l) => at(l, "refectory") < at(l, "laboratory") && at(l, "refectory") < at(l, "darkroom") },
  ],
  seats: [
    { text: "Dr Sarr at the head", holds: (l) => at(l, "sarr") === 0 },
    { text: "Fenn across from Mr Wray", holds: (l) => ACROSS[at(l, "fenn")] === at(l, "wray") },
    { text: "Nobody at Mr Wray's left hand", holds: (l) => LEFT[at(l, "wray")] === null },
    { text: "Mr Hale never came: his is the napkin still folded", holds: (l) => at(l, "hale") === 2 },
    // By any of the three doors. The clues above have settled it already.
    { text: "Dr Ellery by the door", holds: (l) => [1, 3, 4].includes(at(l, "ellery")) },
  ],
};
