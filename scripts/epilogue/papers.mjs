// SPOILERS. Everything there would be to read in the epilogue, which isn't built.
// `at` says where: the ground, the plate, and which of its things leads to it.
// All of it appears only once the last sheet has been signed, and nothing is
// taken away for it: what a thing says now, it goes on saying first.
export const PAPERS = {
  // 1. Notice.
  "slip-42": {
    title: "A slip, sent back", kind: "Requisition slip", at: { slip: "XLII" },
    lines: [
      "XLII. Not in the cabinet.",
      "Drawn once, for the sheet of 1931, and pulped with it. No name was ever entered. Nor was the reason for it.",
      "If you want it, you had better go up and ask for it there.",
    ],
  },
  // 2. Work out.
  "key-1931": {
    title: "The key to the sheet of 1931", kind: "Table, ruled in black", at: { ground: "deep", plate: "stair", part: "stairs" },
    lines: [
      "The sheet itself has gone to be pulped, as they all do. These are its rooms, for whoever has to make the next one.",
      "One square: the Landing, and two Crossings.",
      "Two, end to end: the Passage, the Cloakroom, the Motor House, the Committee Room, the Apparatus Room, the Cold Store.",
      "Three in a row: the Reading Room.",
      "Four, in a block: the Smoking Room, the Copying Room.",
      "With the hall that makes twenty-seven. There are thirty on the ground. One of the others is garden.",
      "C.W.",
    ],
  },
  "pencil-note": {
    title: "A note on the banister", kind: "In violet", at: { ground: "deep", plate: "stair", part: "banister" },
    lines: [
      "They've no plates for up here, so you'll have to do it my way. Pencil a room in where you think it was, and go to bed.",
      "If you have it right, and whatever stood under it and whatever stood over it are both in ink when you leave, it will be there when you next set out. Bare ground needn't be in ink.",
      "If it isn't there, it won't tell you why. It never told me either. The ones that come will wait for the rest.",
      "Casimir has never put a thing back once he has moved it. I should lean on that.",
      "And it's quiet behind the east Crossing. I can always hear if there's a room. There's nothing there to pencil in.",
      "H.L.",
    ],
  },
  "how-i-copy": {
    title: "How I copy a sheet", kind: "Notes, smudged", at: { ground: "below", plate: "tracing", part: "chair" },
    lines: [
      "I lay the new paper on the old sheet, and go over whatever shows through.",
      "If they want a wall moved, I move it. In all these years I have never been asked to put one back.",
      "So a wall, a door or a window that is on the sheet before and on the sheet after was on the one between. And there's nothing on the one between that isn't on one of its neighbours.",
      "It isn't clever. I could do it with my eyes shut, and I think I may have.",
      "C.W.",
    ],
  },
  "minutes-1931": {
    title: "Minutes for the new sheet", kind: "Minute book, 1931", at: { ground: "institute", plate: "records", part: "shelves" },
    lines: [
      "Resolved, that the Hearth Hall be divided, as it eats coal.",
      "Resolved, that the stair come up where it always has, on the left of the front hall, and that it now have somewhere to come up to.",
      "Resolved, that there be two Crossings, side by side, and that the Committee Room have a wall in common with the west one. It is to have nothing else in common with anybody.",
      "Resolved, that we smoke on the west of the house, where the sun goes down.",
      "Mr Wray asked what was to go behind the east Crossing. Nobody had anything for it.",
    ],
  },
  "bill-1931": {
    title: "A builder's bill", kind: "Bill, 1931", at: { ground: "below", plate: "library", part: "ladder" },
    lines: [
      "To moving one safe. Not done. It won't come out. Built the Cold Store round it instead.",
      "To one Passage, running up to the north wall, with a door in the end of it as before. No reason was given.",
      "To big doors in the east wall, for the Motor House.",
      "To one space, straight behind the Crossing on the east. Asked what it was. Nobody knew. No charge.",
    ],
  },
  "drivers-card": {
    title: "To drivers", kind: "Card, ringed by a kettle", at: { ground: "annexe", plate: "gatehouse", part: "kettle" },
    lines: [
      "1931. Turn in off the drive, and straight through the east wall. The Motor House doors will be open.",
      "Ice is for the Cold Store. They keep it in the old safe.",
      "Coats are left next to the front hall, by you the same as by anybody.",
      "If you're wanted by the Committee, there are two Crossings, side by side. It's through the wall from the west one. You'll hear it.",
    ],
  },
  "smoking-rules": {
    title: "Rules of the Smoking Room", kind: "Card, very yellow", at: { ground: "below", plate: "boardroom", part: "portraits" },
    lines: [
      "1. Members will use the west window for the sunset. There is another for the smoke.",
      "2. Nobody is to say that it used to be nicer as a Parlour.",
      "3. Nobody is to say that it will make a nice Boardroom.",
    ],
  },
  "coat-ticket": {
    title: "A cloakroom ticket", kind: "Ticket, number 8", at: { ground: "below", plate: "waiting", part: "chairs" },
    lines: [
      "CLOAKROOM. By the front hall. Please keep this half.",
      "Seven of these have been handed in. This is the eighth, and it's for a coat that's quite dry.",
    ],
  },
  // 3. Reach.
  "space-card": {
    title: "A card on a chair", kind: "In black, not smudged at all", at: { ground: "middle", plate: "space", part: "chair" },
    lines: [
      "1931. I left that space off, as I was sure I should. When I had finished there was still a space.",
      "It has a door on every side, and I can't find that I copied them from anything.",
      "I have drawn a chair in it. I didn't copy that either. I shall have to say that I did.",
      "Somebody will have to draw the next one, and the one after, and I thought they might like somewhere to sit.",
      "C.W.",
    ],
  },
  // 4. Make.
  "second-letter": {
    title: "Another letter from everybody", kind: "Letter, in eight hands", at: { ground: "fair", plate: "vestibule", part: "letter" },
    lines: [
      "To the Surveyor, and from.",
      "We did count. We counted seven, twice, and signed for it. Miss Lorne says that it's always the one with the pencil, and that she ought to have noticed, of all people.",
      "Mr Wray has moved the chair in. He says that he remembers it now. Miss Pell says that it was always eight, and look at the list.",
      "It's drawn on top of the last one, so nothing has been lost. You can hear the old house under it if you put your ear to the floor. It's having its tea.",
      "The eighth hand is yours. You don't remember writing it, but it's right.",
      "Lorne, Wray, Sarr, Hale, Ellery, Fenn, Pell, and",
    ],
  },
  "pencil-label": {
    title: "A label on a pencil", kind: "Luggage label, in violet", at: { ground: "fair", plate: "middle", part: "line" },
    lines: [
      "Found on the step, 14 April 1924. Not mine.",
      "I've always meant to give it back. I drew the hall with it.",
      "If it's yours, or if you know the way it came, please return it.",
      "H.L.",
    ],
  },
  // 5. Wonder.
  "field-1-later": {
    title: "The field book, the same evening", kind: "Page, stuck to the one before", at: { ground: "deep", plate: "field", part: "book" },
    lines: [
      "14 April, later. Something has come through the letter flap, and landed on the step.",
      "I went round to see who was there. There isn't anybody. There isn't a there.",
      "It's a pencil. It's warm, and somebody has sharpened it with a knife, left-handed.",
      "Well. It would be rude not to try it.",
    ],
  },
};

// What things say from then on, after what they say now.
export const SIGNS = {
  hook: { at: { ground: "fair", plate: "lodge", part: "keys" }, say: "Since you signed, there's an eighth hook. It has no key, and the label over it says XLII. Fenn looks at it, and then at you, and goes red." },
  place: { at: { ground: "fair", plate: "boardroom", part: "table" }, say: "Somebody has put an eighth chair at the corner, and not said anything." },
  minutes: { at: { ground: "fair", plate: "parlour", part: "minutes" }, say: "And one more, after all: Resolved, that somebody ask the Surveyor where they sleep." },
  hats: { at: { ground: "fair", plate: "hearth", part: "hat" }, say: "There's another nail beside it, just put in. It's about your height." },
  tread: { at: { ground: "deep", plate: "stair", part: "stairs" }, say: "You count fourteen. The last one goes through where the ceiling was, and somebody has left a sheet of paper on it." },
  hollow: { at: { ground: "below", plate: "kitchen", part: "table" }, say: "One of its legs is on a loose board, by the wall of the front hall. There are stairs under it. They come up just there, and stop." },
  notice: { at: { ground: "below", plate: "passage", part: "buckets" }, say: "The middle one has an old notice pasted round it. 1931. IN CASE OF FIRE, the Passage runs straight to the north wall. Mind the step. There isn't one." },
};

// For a player who has asked for letters. Neither says a word about the last layer.
export const HELP = [
  { lines: ["Surveyor. I've put a hook up. You'll say it's none of my business. But I do the keys, and I like it to come out even.", "Fenn"] },
  { lines: ["Surveyor. If you're looking for XLII, it was on a sheet that you haven't seen. I drew four, and I've only shown you three.", "I should start at the bottom of the stairs, and count.", "C. Wray"] },
];
