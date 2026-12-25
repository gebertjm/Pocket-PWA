// Everything the player can read: at most 120 words each. `lines` are
// paragraphs; `picture` names a drawing in scenes/pictures.js; `teaches` is
// what a puzzle may expect the reader to know (see content/puzzles.js).
export const DOCUMENTS = {
  commission: {
    title: "A letter from the Trustees",
    kind: "Letter",
    lines: [
      "To the Surveyor.",
      "In March 1941 the Institute for Material Memory was found to be gone. There was no rubble and no fire. The front door stood locked in its frame, and a few things were left in the grass.",
      "You have the Institute's cabinet of plans. Lay one on the old footprint and the room stands again, for a while. We can't tell you why.",
      "Go in. Read what you find. Write to us when you know what happened.",
      "The Trustees",
    ],
  },
  "survey-1941": {
    title: "The survey of 1941",
    kind: "Drawing",
    picture: "survey",
    lines: [
      "The plan itself has been cut away with a blade. What is left is the corner with the title and the list of rooms.",
      "The sheet was ruled in squares, one to a bay. Of the rooms there are twelve lines, and one has been ruled out, hard enough to mark the paper.",
    ],
  },
  brochure: {
    title: "A brochure for visitors",
    kind: "Printed leaflet",
    picture: "brochure",
    lines: [
      "Welcome to the Institute. Matter remembers how it was arranged; we are learning to ask it.",
      "Please keep to the passages, and don't touch the glass.",
      "Plan simplified for visitors.",
    ],
  },
  "stoker-card": {
    title: "The stoker's card",
    kind: "Card",
    teaches: ["warmth", "power", "switches"],
    lines: [
      "To whoever has the shovel.",
      "Heat goes through walls and not through doors. What stands against this room is warm.",
      "Passages and Crossings pass it on. No other room does; they keep it.",
      "The dynamo is next door to useless cold. Get her warm before you touch a switch.",
      "Then: never the main before the field is up, and never the lamps before the main.",
    ],
  },
  "porter-card": {
    title: "The porter's round",
    kind: "Card, in pencil",
    teaches: ["round"],
    lines: [
      "My round, for whoever has it after me.",
      "Boiler first. The dynamo straight after, before she cools.",
      "Records is my last.",
      "The Doctor's Darkroom after her Laboratory. I eat before I see to either of the Doctor's rooms.",
      "Hang them up in that order and you'll not go wrong.",
      "T. Fenn",
    ],
  },
  "meal-list": {
    title: "The kitchen's list",
    kind: "List",
    teaches: ["seating"],
    lines: [
      "SUPPERS",
      "Dr Sarr: the head of the table. No salt.",
      "Mr Wray: writes while he eats, left hand. Nobody on that side of him.",
      "Dr Ellery: late. Keep hers hot, and seat her by the door.",
      "Fenn: early, before his round. Across from Mr Wray.",
      "Mr Hale: a tray, taken to XII, as ever. Lay his place all the same. Dr Sarr won't have it cleared.",
    ],
  },
  "plate-book": {
    title: "The book of photographs",
    kind: "Register",
    lines: [
      "Glass plates, exposed and developed. M. Ellery.",
      "16. The Refectory, laid for five. 20 February, noon.",
      "17. North front, under snow. 26 February, morning.",
      "18. North front, the thaw. 28 February, dusk. Nobody in, every window dark.",
      "19. North front again. 2 March, dusk. Not yet developed.",
      "There is no 20.",
    ],
  },
  "stores-ledger": {
    title: "The stores ledger",
    kind: "Ledger",
    lines: [
      "Issued, February 1941.",
      "3rd. Black ink, two bottles. Mr Wray.",
      "3rd. Lamp oil. Fenn, for his rounds.",
      "10th. Developer and fixer. Dr Ellery.",
      "11th. Violet ink, one bottle. Mr Hale. The only call we have for it.",
      "17th. Tracing linen, one roll. Mr Wray.",
      "24th. Black ink, one bottle. Dr Sarr.",
    ],
  },
  "ellery-letter": {
    title: "A letter from Maud Ellery",
    kind: "Letter, not sent",
    lines: [
      "Dear Ottoline,",
      "You offer me a better room, and I'm grateful, and no. I step straight from my darkroom into the Laboratory with the plates still wet, and I won't give that up for a view.",
      "Besides, I've stopped trusting rooms that have been moved. Casimir says a wall is only a line that somebody meant. I used to think he was joking.",
      "Ask him what happened when he drew the Refectory window a foot too far to the left.",
      "Maud",
    ],
  },
  "rounds-log": {
    title: "The rounds log",
    kind: "Log",
    lines: [
      "1 March. All locked. North front from the outside, Records to the Darkroom: ten paces. Light on at Mr Hale's, as ever.",
      "2 March, ten at night. All locked. North front, Records to the Darkroom: ten paces, and plain wall the whole way. No window, no light.",
      "Walked it again. The same.",
      "Went round by the passage and knocked where his door should be. He has only the one. Felt a fool.",
      "I shall ask Mr Wray to look at his plan. He is back on the 4th.",
      "T. Fenn",
    ],
  },
  seating: {
    title: "The backs of the place cards",
    kind: "Five cards",
    lines: [
      "Dr Ottoline Sarr, Director.",
      "Dr Maud Ellery, photographic chemist.",
      "Tobias Fenn, night porter.",
      "Casimir Wray, draughtsman.",
      "Lucan Hale, researcher. Room XII.",
      "And on the last, in another hand: Leave it laid. He'll come and sit down when he's finished. O.S.",
    ],
  },
  "struck-line": {
    title: "The survey under the lamp",
    kind: "Seen in violet light",
    picture: "struck",
    lines: [
      "Mr Wray's lettering stays black. The line ruled through it shines like a wire: it was drawn with another ink.",
      "With the paper dark you can read what lies under it. A number, and no name: XII.",
    ],
  },
  "photo-north": {
    title: "A photograph of the north front",
    kind: "Photograph",
    picture: "north",
    teaches: ["photograph"],
    lines: [
      "The north front at dusk, with old snow lying in patches.",
      "One window is lit, and someone is standing at it. Nothing on the print says when it was taken.",
    ],
  },
  "photo-dated": {
    title: "The back of the photograph",
    kind: "In Dr Ellery's hand",
    lines: [
      "2 March. I set up in the snow and waited for the light to go.",
      "Ten to six, by the Darkroom clock. Mr Hale at his window. He saw me, and waved.",
      "I must print this for him.",
    ],
  },
  "fire-notice": {
    title: "A fire notice",
    kind: "Printed notice",
    lines: [
      "IN CASE OF FIRE",
      "Leave your work. Don't go back for plates.",
      "From the south passage, leave through the Vestibule.",
      "From the north passage, leave by the west door.",
      "Dr Sarr will count heads in front of the building.",
    ],
  },
  register: {
    title: "The register of plates",
    kind: "Register",
    lines: [
      "Every room has its number, and the cabinet knows no other name for it. Write the number on a slip and that plate comes, and not some cousin of it. C. Wray.",
      "I Vestibule. II Passage. III Crossing. IV Furnace Room. V Dynamo Room. VI Porter's Lodge. VII Refectory. VIII Records Room. IX Drawing Office. X Laboratory.",
      "XIII Darkroom.",
      "Lent: 2 March, the survey, to Mr Hale for the afternoon. Back by supper. O.S., for C.W.",
    ],
  },
  "sarr-note": {
    title: "A note in Dr Sarr's hand",
    kind: "Note, pinned to an old drawing",
    teaches: ["cupboard"],
    lines: [
      "Lucan,",
      "You asked what stood here before. This is the sheet of 1937, or what it has left. Every room on it has gone, a line at a time, but one: my old study.",
      "They built the Laboratory over it. I used to hear Casimir in the passage, through the back of the cupboard. He hums.",
      "I won't forbid it. But if you must try your idea on a room, let it be one that is yours to lose.",
      "O.S.",
    ],
  },
  "hale-note": {
    title: "A note from Lucan Hale",
    kind: "Letter, sealed",
    lines: [
      "Dear Ottoline,",
      "You kept your sherry in here, so you'll look here first.",
      "The building does as its plan says. I'm sure of it, and I won't prove it on anyone else's room. So I shall try it on mine, from the inside, with the door shut.",
      "If I'm right there will be plain wall by supper, and no harm to anybody. If I'm wrong you may charge me for the ink.",
      "Don't let Casimir draw me back to be kind. Not until you know what I've learned in here. I'll find a way to tell you.",
      "Lucan",
    ],
  },
  "office-rules": {
    title: "Rules of the drawing office",
    kind: "Pinned to the wall",
    lines: [
      "1. Measure first. The building is always right.",
      "2. No door of mine opens on a wall, or off the edge of the sheet.",
      "3. Pencil for what you think. Ink for what is so.",
      "4. Black ink, and only black.",
      "5. If a line looks wrong, go and stand in it.",
      "6. If I have no plate for a gap, and everything round it is so, then the gap is so too. Ink it without measuring.",
      "C. Wray",
    ],
  },
};
