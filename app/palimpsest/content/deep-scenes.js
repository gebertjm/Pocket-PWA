// What is in each room of the fourth ground, as in scenes.js: first the sheet
// of 1924, and then what is new in the rooms of 1937.
import { BELOW_SCENES } from "./below-scenes.js";
import { SCENES } from "./scenes.js";

const lamp = { name: "The lamp", say: "An oil lamp, trimmed and lit. The wick hasn't burned down at all." };

export const DEEP_SCENES = {
  vestibule: {
    about: "The first hall. The walls are so new that you can see the pencil under the paint.",
    glows: true,
    parts: {
      letter: { ...SCENES.vestibule.parts.letter, document: "deep-letter", cases: [{ when: { solved: "first" }, document: "deep-reply" }] },
      brochure: { name: "A rack, and a bill", document: "printer-bill" },
      compass: { name: "A compass in the floor", say: "Only scratched into the boards, with a nail. North is straight ahead.", mark: [0.96, 0.2] },
      form: { ...SCENES.vestibule.parts.form, board: "first", cases: [{ when: { solved: "first" } }, { when: { all: [{ knows: "field-2" }, { knows: "first-copy" }, { knows: "first-seen" }, { attested: "early-middle" }] }, gone: false }] },
      lamp,
    },
  },
  passage: {
    about: "A corridor of bare boards. It smells of sawdust.",
    parts: {
      notice: { name: "A card on the wall", say: "This passage has a door on the west for the Parlour. The one at the north end opens on the grass. It's the only door in the house that goes nowhere on purpose, and I like to know it's there. H.L.", mark: [1, 0] },
      buckets: { name: "Three buckets", say: "For sawdust. Somebody has been sweeping up after the drawing.", mark: [0.95, 0.1] },
      floor: { name: "The floor", say: "New boards, and a line snapped down them in violet chalk. They've been laid to the line, and not the other way about.", mark: [0.75, 0.15] },
      lamp,
    },
  },
  crossing: {
    about: "Four doors, all of them the same.",
    parts: {
      signs: { name: "Four signs", say: "In violet. South, the Front Door. West, the Field Office. East, the Cart Shed. The fourth is over the north door, and there's nothing on it." },
      patch: { name: "A plate on the ledge", say: "Bread, cheese and a slice of ham, with a cloth over them. When you look again there are only crumbs." },
      lamp,
    },
  },
  hearth: {
    about: "One high room, and a fireplace that you could stand up in.",
    parts: {
      grate: {
        name: "The hearth", choose: "fire", mark: [0.85, 0.15],
        say: "An iron damper on a chain, a basket of sticks, old newspapers and a box of matches. The grate has been swept.",
        cases: [{ when: { solved: "fire" }, choose: null, say: "Burning, and well. The stone all the way up is too hot to lean on." }],
      },
      card: { name: "A card on the mantelpiece", document: "hearth-card" },
      settle: { name: "A settle", say: "Room for five. They've each carved a place.", mark: [0.9, 0.2] },
      hat: { name: "A straw hat", say: "On a nail by itself. There's a pencil through the band.", mark: [0.9, 0.1] },
      lamp,
    },
  },
  parlour: {
    about: "Five armchairs, all turned to look at the door that you came in by.",
    parts: {
      chairs: { name: "Five armchairs", say: "The cushions are dented. Nobody has thought to bring in a sixth.", mark: [0.85, 0.2] },
      minutes: { name: "A minute book", document: "founders", mark: [0.9, 0.1] },
      painting: { name: "A painting over the bookcase", say: "A front door in a field, in full sun, and five people having a picnic in front of it. One of them is looking at the letter flap.", mark: [0.95, 0.1] },
      seal: { name: "A seal on a stand", say: "Brass. It shows a door, and round it: WHAT IS IT THE DOOR OF?", mark: [0.9, 0.1] },
      lamp,
    },
  },
  drafting: {
    about: "A great bare floor, chalked from wall to wall, with daylight all over it.",
    parts: {
      sheet: {
        name: "A sheet pinned to the floor", take: "first", mark: [0.9, 0.2],
        say: "Large, thick and perfectly blank. But you can feel lines in it with a fingertip, where a pen has pressed. It has lain a long time in the sun.",
        cases: [{ when: { any: [{ has: "first" }, { solved: "stow" }] }, name: "Four pins", take: null, say: "And a square of floor between them that is darker than the rest." }],
      },
      rules: { name: "Writing on the floor", document: "floor-rules", mark: [0.95, 0.2] },
      stool: { name: "A pair of steps", say: "For looking at it from above. The top tread is worn.", mark: [0.9, 0.1] },
      windows: { name: "The windows", say: "Two on the north, and one on the east. The field goes on for as far as you can see. She hadn't drawn anything out there, so it's only a field.", mark: [0.12, 0.3] },
      lamp,
    },
  },
  field: {
    about: "A trestle, a stool and a window on the west. Half of it is still a tent.",
    parts: {
      book: { name: "A field book", document: "field-1", mark: [0.9, 0.1] },
      canvas: { name: "Some canvas", say: "A tent, rolled up. She has written on it: until there's something better.", mark: [0.85, 0.2] },
      slips: { name: "A pad of slips", say: "Requisition slips, the very first ones. The box for a number is there already. Nothing has one yet.", mark: [0.9, 0.1] },
      boots: { name: "A pair of boots", say: "Muddy, and small. The walking shoes that go with them aren't here.", mark: [0.9, 0.1] },
      lamp,
    },
  },
  instruments: {
    about: "A narrow room, a long bench, and five pegs over it.",
    parts: {
      pegs: { name: "Five pegs", board: "pegs", intro: "A pencil on a string, a chain, a level, a staff that folds, and a ruling pen. Somebody has tidied them, and they're in no order at all.", mark: [0.96, 0.15] },
      card: { name: "A card over the pegs", document: "peg-card" },
      drawer: { name: "A drawer in the bench", say: "Shut fast. There's no handle on it.", mark: [0.9, 0.2], cases: [{ when: { solved: "pegs" }, name: "The open drawer", say: null, document: "field-2" }] },
      theodolite: { name: "A theodolite", say: "You put your eye to it. It's trained on the front door, through two walls.", mark: [0.8, 0.1] },
      lamp,
    },
  },
  pantry: {
    about: "Stone shelves, and hams on hooks.",
    parts: {
      safe: {
        name: "A safe in the outside wall", accepts: "stow", mark: [0.9, 0.12],
        say: "A wire door, and a deep square hole behind it. It's empty.",
        cases: [{ when: { solved: "stow" }, accepts: null, say: "Your sheet is at the back, where the cold is." }],
      },
      list: { name: "A list on the door", document: "pantry-list" },
      hams: { name: "Hams", say: "Three, on hooks. One has been cut from, by five people and then by one.", mark: [0.9, 0.2] },
      crock: { name: "A crock of flour", say: "Somebody has drawn a very small house in it, with a finger.", mark: [0.85, 0.15] },
      lamp,
    },
  },
  clockroom: {
    about: "Hardly a room: a tall clock, and somewhere to stand and wind it.",
    parts: {
      clock: {
        name: "The clock", choose: "clock", mark: [0.85, 0.1],
        say: "Stopped, with both hands hanging straight down. You could set them to any hour you like. Which?",
        cases: [
          { when: { all: [{ solved: "clock" }, { not: { solved: "trunk" } }, { not: { has: "trunkkey" } }] }, choose: null, say: "Ten to eight, and going. Behind the face a small key hangs on a hook.", take: "trunkkey" },
          { when: { solved: "clock" }, choose: null, say: "Ten to eight, and going. It was ten to eight when you set it." },
        ],
      },
      card: { name: "The clock's card", document: "clock-card" },
      weights: { name: "The weights", say: "Two of lead and one of sand. The sand is keeping up.", mark: [0.9, 0.3] },
      lamp,
    },
  },
  stair: {
    about: "A fine wide staircase. You can see that it doesn't go anywhere.",
    parts: {
      stairs: { name: "The stairs", say: "You go up all thirteen, and put your hand flat on the ceiling. It's warm, as if somebody up there had their hand on it too.", mark: [0.6, 0.15] },
      notice: { name: "A notice", document: "stair-card" },
      banister: { name: "The banister", say: "Polished at the bottom, where people have set out. Not at the top.", mark: [0.95, 0.1] },
      lamp,
    },
  },
  cartshed: {
    about: "Cobbles, a cart, and big doors on the east with a window in them.",
    parts: {
      trunk: {
        name: "A trunk", accepts: "trunk", mark: [0.9, 0.15],
        say: "On the back of the cart, roped, with a label: H. LORNE. TO GO. It's locked.",
        cases: [{ when: { solved: "trunk" }, name: "The open trunk", say: null, document: "ticket", accepts: null }],
      },
      board: { name: "A board on the wall", say: "In at the west end, from the crossing. Two doors on the north: the first for the instruments, the second for the pantry. The cart goes out on the east, when Miss Lorne is ready.", mark: [0.95, 0.1] },
      harness: { name: "A harness", say: "For a small horse. There's no horse on the plan.", mark: [0.9, 0.1] },
      wheel: { name: "A wheel", say: "It has never been round. It's quite clean.", mark: [0.9, 0.15] },
      lamp,
    },
  },
  middle: {
    about: "A narrow place with a door in every wall. You'd walk straight through it if you weren't looking.",
    glows: true,
    parts: {
      bed: { name: "A camp bed", document: "middle-note", mark: [0.9, 0.15] },
      line: { name: "Pictures on a line", say: "Rooms, dozens of them, very small and very neat. Under each is somebody's name. None of them is hers.", mark: [0.95, 0.15] },
      cup: { name: "A cup", say: "Half full, and warm. You can hear humming. It stops when you do, and goes on when you turn away. You know the tune.", mark: [0.9, 0.1] },
      coat: { name: "A nail in the wall", say: "For a hat. The hat is in the Hearth Hall.", mark: [0.9, 0.1] },
      lamp,
    },
  },
};

// A hollow in the wall of a room of 1937, over the safe of 1924.
export const DEEP_HOLLOW = {
  name: "A hollow in the wall",
  say: "Cold, and quite empty, and smelling a little of ham.",
  cases: [{ when: { all: [{ solved: "stow" }, { not: { solved: "pass" } }, { not: { has: "first" } }] }, say: "You press the wall and part of it gives. Behind it is a roll of paper, thirteen years older than when you put it there. It's still blank.", take: "first" }],
};

const { library, study, kitchen, boardroom, vestibule } = BELOW_SCENES;
export const OVER_SCENES = {
  ...BELOW_SCENES,
  vestibule: { ...vestibule, parts: { ...vestibule.parts, form: { name: "A form under the door", gone: true, say: "Accepted." } } },
  kitchen: { ...kitchen, parts: { ...kitchen.parts, hoist: { name: "A hoist in the wall", say: "It comes up with a bowl of soup in it, and a spoon. You think it's meant for you.", mark: [0.9, 0.1] } } },
  study: {
    ...study,
    parts: {
      ...study.parts,
      cupboard: { ...study.parts.cupboard, say: "Sherry, and two glasses. One of them is wet. There's plenty of room at the back.", accepts: "pass", cases: [{ when: { solved: "pass" }, accepts: null, say: "A roll of paper is standing at the back, behind the sherry. It'll be there in four years." }] },
    },
  },
  library: {
    ...library,
    parts: {
      ...library.parts,
      builder: {
        name: "A copy-book", choose: "pages", mark: [0.9, 0.1],
        say: "Mr Wray's, from the years when he was learning. It has been lying against that wall in the damp for a long time.",
        cases: [{ when: { solved: "pages" }, choose: null, say: null, document: "first-copy" }],
      },
    },
  },
  boardroom: {
    ...boardroom,
    parts: {
      ...boardroom.parts,
      table: { name: "A paper by the nearest plate", document: "hale-learned", mark: [0.9, 0.2] },
      panel: { name: "The panelling", say: "Oak, from floor to ceiling. Behind it somebody is putting a stopper back in a bottle.", mark: [0.5, 0.3] },
    },
  },
};
