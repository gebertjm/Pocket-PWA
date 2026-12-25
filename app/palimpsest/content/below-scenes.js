// What is in each room of the third ground, as in scenes.js: first the sheet
// of 1937, and then what is new in the rooms of 1941.
import { SCENES } from "./scenes.js";

const lamp = { name: "The lamp", say: "A gas bracket, turned low. It has been burning for some time, and so has the match beside it." };

export const BELOW_SCENES = {
  vestibule: {
    about: "The same hall, four years younger. The paint is wet.",
    glows: true,
    parts: {
      letter: { ...SCENES.vestibule.parts.letter, document: "below-letter", cases: [{ when: { solved: "supper" }, document: "below-reply" }] },
      brochure: { name: "A rack of brochures", say: "The same leaflet, with an extra line that they must have cut later: The Trustees dine in the building on Thursdays." },
      compass: { name: "A compass in the floor", say: "The brass is bright, and the last tile round it is still loose. North is straight ahead.", mark: [0.96, 0.2] },
      form: { ...SCENES.vestibule.parts.form, board: "supper", cases: [{ when: { solved: "supper" } }, { when: { all: [{ knows: "photo-supper" }, { knows: "minutes" }, { knows: "same-hand" }] }, gone: false }] },
      lamp,
    },
  },
  passage: {
    about: "A corridor, newly plastered. It smells of putty and hot lead.",
    parts: {
      notice: { name: "A card on the wall", document: "main-card" },
      buckets: { name: "Fire buckets", say: "Three, and brand new. There isn't a cigarette end in any of them yet.", mark: [0.95, 0.1] },
      floor: { name: "The floor", say: "Fresh boards. Between two of them you can see a pipe as thick as your arm.", mark: [0.75, 0.15] },
      lamp,
    },
  },
  crossing: {
    about: "Four doors, and a brass plate in the floor: MAIN.",
    parts: {
      signs: { name: "Four signs", say: "Lettered by hand, and still tacky. The W has a bar across the middle." },
      patch: { name: "A patch of new plaster", say: "They've filled in a doorway here. It must have been open for about a week." },
      lamp,
    },
  },
  study: {
    about: "Books, a desk, and a cupboard in the wall.",
    glows: true,
    parts: {
      cupboard: {
        name: "The cupboard", mark: [0.9, 0.1],
        say: "Sherry, two glasses, and an envelope gummed to the back. The gum is still wet, and it won't come away. It'll want a few years.",
        accepts: "leave",
        cases: [{ when: { solved: "leave" }, say: "The box is at the back, behind the sherry. You leave it alone.", accepts: null }],
      },
      desk: { name: "The desk", say: "Tidy. There's a place set for one, and it hasn't been used since the others came down.", mark: [0.1, 0.2] },
      diary: { name: "A page on the desk", document: "study-diary", mark: [0.9, 0.1] },
      chair: { name: "An armchair", say: "Warm.", mark: [0.85, 0.15] },
      lamp,
    },
  },
  kitchen: {
    about: "A black range, a scrubbed table, and a pot with its lid rattling.",
    glows: true,
    parts: {
      bells: { name: "Five bells", board: "bells", intro: "Five bells on springs, and a label over each. The labels have been taken down to be dusted, and put back anyhow.", mark: [0.97, 0.2] },
      card: { name: "A card by the bells", document: "bell-card" },
      pot: { name: "The pot", say: "Soup, for six.", mark: [0.9, 0.2] },
      hoist: {
        name: "A hoist in the wall", say: "A little lift on a rope, for trays. The shaft is empty.", mark: [0.9, 0.1],
        cases: [
          { when: { all: [{ solved: "bells" }, { not: { has: "plate" } }, { not: { solved: "leave" } }, { not: { solved: "enlarge" } }] }, say: "A flat wooden box, and a label tied to it: 20.", reads: "plate-label", take: "plate" },
          { when: { solved: "bells" }, say: "Empty, but for a label: 20.", reads: "plate-label" },
        ],
      },
      table: { name: "The table", say: "Flour, and the print of a small hand in it. The edges haven't started to blur.", mark: [0.15, 0.2] },
      lamp,
    },
  },
  waiting: {
    about: "Chairs round the walls. Nobody is waiting.",
    parts: {
      book: { name: "The post book", document: "post-book", mark: [0.9, 0.1] },
      chairs: { name: "The chairs", say: "Hard, and all the same, except the one nearest the door, which has given up.", mark: [0.26, 0.03] },
      clock: { name: "The clock", say: "Ten to eight. It was ten to eight when you came in, and it's going.", mark: [0.9, 0.1] },
      window: { name: "The windows", say: "It's dusk outside, in June, with snow on the ground.", mark: [0.88, 0.3] },
      lamp,
    },
  },
  library: {
    about: "Three bays of books, and a ladder on a rail.",
    parts: {
      shelves: { name: "The shelves", say: "Every book is about this house. The last one is open at a page that says you are reading it.", mark: [0.1, 0.55] },
      builder: { name: "The builder's book", document: "main-run", mark: [0.9, 0.1] },
      ladder: { name: "The ladder", say: "It rolls to where you were going to look.", mark: [0.6, 0.12] },
      sign: { name: "A sign", say: "SILENCE. Under it somebody has added, very small: please." },
      lamp,
    },
  },
  music: {
    about: "A piano against the far wall, and five chairs in a half circle.",
    parts: {
      piano: { name: "The piano", say: "One tune is worn into the keys, all of it below the middle. You know it. You've heard it hummed, somewhere behind a wall.", mark: [0.85, 0.15] },
      stand: { name: "A music stand", say: "Blank paper, ruled in squares.", mark: [0.9, 0.1] },
      chairs: { name: "Five chairs", say: "And the marks of a sixth on the boards, where it has been taken in to supper.", mark: [0.9, 0.15] },
      programme: { name: "A programme", document: "programme", mark: [0.9, 0.1] },
      lamp,
    },
  },
  telephone: {
    about: "A cupboard with a door at each end and a telephone between them.",
    parts: {
      telephone: {
        name: "The telephone", choose: "telephone", mark: [0.9, 0.12],
        say: "An oak box, a handle, and a horn to hold to your ear. You turn the handle. “Which room?” says the exchange.",
        cases: [{ when: { solved: "telephone" }, choose: null, say: "You put the horn to your ear. A clock is ticking, a long way up." }],
      },
      directory: { name: "A printed card", document: "directory" },
      pad: { name: "A pad", say: "Someone has been drawing on it while they listened: one square, over and over, each a little inside the last.", mark: [0.9, 0.1] },
      stool: { name: "A stool", say: "Too low to reach the telephone from.", mark: [0.9, 0.15] },
      lamp,
    },
  },
  boardroom: {
    about: "A long table, laid for supper. All the chairs are pushed back a little, and you can hear nobody.",
    glows: true,
    parts: {
      table: {
        name: "The table", mark: [0.9, 0.2],
        say: "Six places. Five have been used, and the soup in them is still moving. The sixth is laid the wrong way round.",
        cases: [{ when: { solved: "supper" }, say: "Six places. Somebody has moved the sixth chair out by an inch, to be ready." }],
      },
      panel: {
        name: "The panelling", say: "Oak, from floor to ceiling. You knock along it. It's solid all the way.", mark: [0.5, 0.3],
        cases: [{ when: { hollow: "boardroom" }, name: "A panel that sounds hollow", say: null, document: "minutes" }],
      },
      seal: { name: "A stand for a seal", say: "Empty. There's a ring in the dust, four years wide.", mark: [0.9, 0.15] },
      portraits: { name: "Five portraits", say: "The Trustees, 1924 to 1937. They look as though they can smell the sea.", mark: [0.9, 0.1] },
      windows: { name: "The windows", say: "Two side by side, and a third round the corner. In the dark glass the table looks full.", mark: [0.12, 0.3] },
      lamp,
    },
  },
  tracing: {
    about: "A sloping table with a sheet of glass let into it, and light coming up through that.",
    parts: {
      glass: {
        name: "The glass", mark: [0.85, 0.2], choose: "hands",
        say: "You lay the Trustees' letter on it. You have five other papers with you that somebody wrote by hand. Which do you slide underneath?",
        cases: [{ when: { solved: "hands" }, name: "Two sheets on the glass", choose: null, say: null, document: "same-hand" }],
      },
      card: { name: "A card on the glass", document: "tracing-card", mark: [0.9, 0.1] },
      tray: { name: "A letter tray", say: "THE TRUSTEES, on a brass label. It's full, and every letter in it has been answered.", mark: [0.9, 0.1] },
      chair: { name: "A chair", say: "One.", mark: [0.9, 0.2] },
      lamp,
    },
  },
};

// A hollow in the wall of a room of 1941, over a cupboard of 1937. Any room can
// have one, so it has a button and no drawing (ui/scene.js).
const EMPTY = "Four years of dust, and a ring where a bottle stood.";
export const HOLLOW = {
  name: "A hollow in the wall",
  say: EMPTY,
  cases: [
    { when: { all: [{ not: { solved: "steam" } }, { not: { has: "envelope" } }] }, say: "You press the wall and part of it gives. Behind it there's an envelope, gummed down and sealed. The dust on it is four years deep.", take: "envelope" },
    { when: { all: [{ solved: "pass" }, { not: { solved: "reveal" } }, { not: { has: "first" } }] }, say: "You press the wall and part of it gives. Behind it there's a roll of paper, seventeen years old. You put it there yourself.", take: "first" },
    { when: { all: [{ solved: "leave" }, { not: { has: "plate" } }] }, say: "You press the wall and part of it gives. Behind it there's a flat wooden box. You put it there an hour ago. The label has gone brown.", take: "plate" },
    { when: {}, say: EMPTY },
  ],
};
const OVER = { hides: ["laboratory", 2, "W"] };

const { laboratory, passage, refectory } = SCENES;
export const ABOVE_SCENES = {
  ...SCENES,
  passage: { ...passage, parts: { ...passage.parts, floor: { ...passage.parts.floor, say: "The boards are up. They've had the pipes out, and sold them. Further down, in the clay, there's an older pipe that nobody could shift." } } },
  refectory: { ...refectory, parts: { ...refectory.parts, radiator: { ...refectory.parts.radiator, accepts: "steam", say: { warm: "Too hot to keep your hand on. The tray of water on top of it is steaming.", cold: "Stone cold. There's a tray of water on top of it, against the dry." }, cases: [{ when: { solved: "steam" }, accepts: null }] } } },
  laboratory: {
    ...laboratory,
    parts: {
      enlarger: {
        name: "The enlarger", accepts: "enlarge", mark: [0.9, 0.12],
        say: { powered: "A tin lantern on a post, with a lens in front and a slot for a glass plate. It throws an empty white square on the wall.", dead: "A tin lantern on a post, with a lens in front and a slot for a glass plate. Dead." },
        cases: [{ when: { solved: "enlarge" }, name: "The enlarger, and what it shows", document: "photo-supper", say: null, accepts: null }],
      },
      steady: { name: "A card by the enlarger", document: "enlarger-card" },
      ...laboratory.parts,
      benchlamp: {
        ...laboratory.parts.benchlamp,
        cases: [{ when: { has: "first" }, accepts: "reveal" }, ...laboratory.parts.benchlamp.cases, { when: { solved: "reveal" }, name: "The first sheet, under the lamp", say: null, document: "first-seen", accepts: null }],
      },
      // Drawn, where it's the Laboratory that stands there as it really stood.
      cupboard: { name: laboratory.parts.cupboard.name, gone: true, say: EMPTY, mark: laboratory.parts.cupboard.mark, cases: HOLLOW.cases.map(({ when, ...then }) => ({ ...then, when: { all: [OVER, when] }, gone: false })) },
    },
  },
};
