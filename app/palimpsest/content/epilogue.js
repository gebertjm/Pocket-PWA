// SPOILERS. What there is once the last sheet is signed: papers, and what things
// in rooms you know say as well. None of it takes anything away: what a thing
// said, it goes on saying first (ui/scene.js). docs/palimpsest/spoilers-epilogue.md
// has how it goes together. It is a preview for now, so it's there only for a
// player who has turned it on in Settings.
import { MIDDLE_TRUTH } from "./middle.js";

export const EPILOGUE_DOCUMENTS = {
  "slip-42": {
    title: "A slip, sent back", kind: "Requisition slip",
    lines: [
      "XLII. Not in the cabinet.",
      "Drawn once, for the sheet of 1931, and pulped with it. No name was ever entered. Nor was the reason for it.",
      "If you want it, you had better go up and ask for it there.",
    ],
  },
  "key-1931": {
    title: "The key to the sheet of 1931", kind: "Table, ruled in black",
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
    title: "A note on the banister", kind: "In violet",
    lines: [
      "They've no plates for up here, so do it my way. Pencil a room in where you think it was, and go to bed.",
      "If you're right, and whatever stood under it and over it is in ink when you leave, it will be there when you next set out. Bare ground needn't be in ink.",
      "If it isn't there, it won't tell you why. It never told me. The ones that come will wait for the rest.",
      "Casimir has never put a thing back once he has moved it. I should lean on that.",
      "And it's quiet behind the east Crossing. I can always hear a room. There's nothing there to pencil in.",
      "H.L.",
    ],
  },
  "how-i-copy": {
    title: "How I copy a sheet", kind: "Notes, smudged",
    lines: [
      "I lay the new paper on the old sheet, and go over whatever shows through.",
      "If they want a wall moved, I move it. In all these years I have never been asked to put one back.",
      "So a wall, a door or a window that is on the sheet before and on the sheet after was on the one between. And there's nothing on the one between that isn't on one of its neighbours.",
      "It isn't clever. I could do it with my eyes shut, and I think I may have.",
      "C.W.",
    ],
  },
  "minutes-1931": {
    title: "Minutes for the new sheet", kind: "Minute book, 1931",
    lines: [
      "Resolved, that the Hearth Hall be divided, as it eats coal.",
      "Resolved, that the stair come up where it always has, on the left of the front hall, and that it now have somewhere to come up to.",
      "Resolved, that there be two Crossings, side by side, and that the Committee Room have a wall in common with the west one. It is to have nothing else in common with anybody.",
      "Resolved, that we smoke on the west of the house, where the sun goes down.",
      "Mr Wray asked what was to go behind the east Crossing. Nobody had anything for it.",
    ],
  },
  "bill-1931": {
    title: "A builder's bill", kind: "Bill, 1931",
    lines: [
      "To moving one safe. Not done. It won't come out. Built the Cold Store round it instead.",
      "To one Passage, running up to the north wall, with a door in the end of it as before. No reason was given.",
      "To big doors in the east wall, for the Motor House.",
      "To one space, straight behind the Crossing on the east. Asked what it was. Nobody knew. No charge.",
    ],
  },
  "drivers-card": {
    title: "To drivers", kind: "Card, ringed by a kettle",
    lines: [
      "1931. Turn in off the drive, and straight through the east wall. The Motor House doors will be open.",
      "Ice is for the Cold Store. They keep it in the old safe.",
      "Coats are left next to the front hall, by you the same as by anybody.",
      "If you're wanted by the Committee, there are two Crossings, side by side. It's through the wall from the west one. You'll hear it.",
    ],
  },
  "smoking-rules": {
    title: "Rules of the Smoking Room", kind: "Card, very yellow",
    lines: [
      "1. Members will use the west window for the sunset. There is another for the smoke.",
      "2. Nobody is to say that it used to be nicer as a Parlour.",
      "3. Nobody is to say that it will make a nice Boardroom.",
    ],
  },
  "coat-ticket": {
    title: "A cloakroom ticket", kind: "Ticket, number 8",
    lines: [
      "CLOAKROOM. By the front hall. Please keep this half.",
      "Seven of these have been handed in. This is the eighth, and it's for a coat that's quite dry.",
    ],
  },
  "space-card": {
    title: "A card on a chair", kind: "In black, not smudged at all",
    lines: [
      "1931. I left that space off, as I was sure I should. When I had finished there was still a space.",
      "It has a door on every side, and I can't find that I copied them from anything.",
      "I have drawn a chair in it. I didn't copy that either. I shall have to say that I did.",
      "Somebody will have to draw the next one, and the one after, and I thought they might like somewhere to sit.",
      "C.W.",
    ],
  },
};

// By ground, sheet, room and thing: what it says as well, and what can be read
// there. `when` is as in any scene.
const met = { all: [{ ink: "early-stair" }, { ink: "old-kitchen" }] };
export const ALSO = {
  institute: { 1941: {
    records: { shelves: { say: "The box for 1931 is lighter than the others. There's only a minute book in it.", reads: "minutes-1931" } },
  } },
  annexe: { "1941-annexe": {
    gatehouse: { kettle: { say: "It's standing on a card, to save the table.", reads: "drivers-card" } },
  } },
  below: { 1937: {
    kitchen: { table: { say: "One of its legs is on a loose board, by the wall of the front hall. There are stairs under it. They come up just there, and stop." } },
    passage: { buckets: { say: "The middle one has an old notice pasted round it. 1931. IN CASE OF FIRE, the Passage runs straight to the north wall. Mind the step. There isn't one." } },
    tracing: { chair: { say: "It has a short leg, and some folded notes under it.", reads: "how-i-copy" } },
    library: { ladder: { say: "This time it stops at a shelf with nothing on it but a bill.", reads: "bill-1931" } },
    boardroom: { portraits: { say: "One is hung over a card that has gone very yellow. You can see the edges.", reads: "smoking-rules" } },
    waiting: { chairs: { say: "Something has slipped down the side of that one.", reads: "coat-ticket" } },
  } },
  deep: { 1924: {
    stair: {
      stairs: { when: met, say: "Then you come down and count again, and there are fourteen. The last one goes through where the ceiling was, and somebody has left a sheet of paper on it.", reads: "key-1931" },
      banister: { when: met, say: "It goes up further than it did. There's a note tied to the end of it.", reads: "pencil-note" },
    },
  } },
  fair: { new: {
    lodge: { keys: { say: "Since you signed, there's an eighth hook. It has no key, and the label over it says XLII. Fenn looks at it, and then at you, and goes red." } },
    boardroom: { table: { say: "Somebody has put an eighth chair at the corner, and not said anything." } },
    parlour: { minutes: { say: "And one more, after all: Resolved, that somebody ask the Surveyor where they sleep." } },
    hearth: { hat: { say: "There's another nail beside it, just put in. It's about your height." } },
  } },
};

// For a player who has asked for letters: each until something is so.
const CLUES = ["how-i-copy", "minutes-1931", "bill-1931", "drivers-card", "smoking-rules", "coat-ticket"];
const rooms = Object.keys(MIDDLE_TRUTH).filter((id) => !["mid-space", "mid-garden"].includes(id)).map((attested) => ({ attested }));
export const EPILOGUE = {
  opens: { knows: "last-letter" },
  // Numbers the cabinet has no plate for, and what comes back instead.
  slips: { XLII: "slip-42" },
  letters: [
    { lines: ["Surveyor. I've put a hook up. You'll say it's none of my business. But I do the keys, and I like it to come out even.", "Fenn"], until: { knows: "slip-42" } },
    { lines: ["Surveyor. If you're looking for XLII, it was on a sheet that you haven't seen. I drew four, and I've only shown you three.", "I should start at the bottom of the stairs, and count.", "C. Wray"], until: { knows: "key-1931" } },
    { lines: ["Surveyor. People leave things about. There's a bill up the ladder in the Library, and a ticket down a chair in the Waiting Room, and that's only where I've dusted.", "Pell"], until: { all: CLUES.map((id) => ({ knows: id })) } },
    ...["pencil-note", "key-1931", "how-i-copy"].map((document) => ({ document, until: { all: rooms } })),
  ],
};
