// SPOILERS. What is in each room of the sheet between, as in scenes.js. Each is
// caught halfway from one room you know to another (`from`, in middle.js).
const lamp = { name: "The lamp", say: "An oil lamp, with a flex hanging out of it. It's lit, and you can't tell by which." };
const said = (name, say, mark) => ({ name, say, ...(mark ? { mark } : {}) });

export const MIDDLE_SCENES = {
  vestibule: {
    about: "The front hall, seven years on. The paint is wet on one side of the door and peeling on the other.",
    glows: true,
    parts: {
      letter: said("A letter on the ledge", "To the Surveyor. The envelope is sealed, and there's nothing in it yet."),
      brochure: said("A rack of leaflets", "They fold out to a plan. Every one of them is blank, and there's a pencil on a string."),
      compass: said("A compass in the floor", "Half of it is brass. The other half is still scratched in with a nail. They agree about north.", [0.96, 0.2]),
      lamp,
    },
  },
  passage: {
    about: "A corridor that runs straight at the north wall, and is sorry when it gets there.",
    parts: {
      notice: said("A notice", "IN CASE OF FIRE, see over. It has been pasted to the wall.", [1, 0]),
      buckets: said("Three buckets", "Sawdust in one and sand in the next. The last has a little of each.", [0.95, 0.1]),
      floor: said("The floor", "Worn already, down the middle. More feet have gone up to that end door than have come back.", [0.75, 0.15]),
      lamp,
    },
  },
  crossing: {
    about: "Four doors. You'd think that there was only one Crossing, if you couldn't hear somebody in the other.",
    parts: {
      signs: said("The signs", "Enamel, and quite blank. He was waiting to be told the numbers."),
      patch: said("A doorway, bricked up", "The mortar's wet. A mason has left a chisel on the ledge. Nobody will want it for ten years."),
      lamp,
    },
  },
  landing: {
    about: "The top of the stairs. So there was something up here.",
    parts: {
      stairs: said("The stairs", "Fourteen, going down. From up here there have never been any fewer.", [0.85, 0.2]),
      floor: said("A mark on the boards", "A hand, pressed flat, in the dust. You put yours on it. It fits. The board is warm, as if somebody underneath had their hand on it too.", [0.95, 0.1]),
      pan: said("A saucepan on a nail", "There won't be a kitchen here for six years. Miss Pell likes to be ready.", [0.95, 0.1]),
      lamp,
    },
  },
  cloakroom: {
    about: "Pegs along one wall, and a tall clock's case with its door open.",
    parts: {
      clock: said("The clock's case", "The clock has been taken out, and a rail put in. Three umbrellas are hanging where the weights were. In there it's still ten to eight.", [0.9, 0.12]),
      coats: said("Seven pegs", "Seven tickets, and eight coats. Two of them are on number 6, and there's a blanket over those. That will be Fenn.", [0.95, 0.1]),
      peg: {
        name: "The last peg", mark: [0.9, 0.1],
        say: "Number 8. There's a hanger on it, and nothing on the hanger. It's still swinging.",
        cases: [{ when: { knows: "coat-ticket" }, say: "Number 8. There's a hanger on it, and nothing on the hanger. You have the ticket, and you look down, and you have the coat." }],
      },
      chairs: said("Some chairs", "In a row, under a dust sheet, waiting to be a Waiting Room.", [0.9, 0.2]),
      lamp,
    },
  },
  motor: {
    about: "Cobbles, and a smell of petrol and horse.",
    parts: {
      car: said("A motor car", "It's the cart. They've sawn the shafts off, and screwed a lamp to each side. Where the horse used to be there's a small, worried engine.", [0.85, 0.15]),
      harness: said("A harness on a hook", "Nobody has told it.", [0.9, 0.1]),
      board: said("A board on the wall", "Two doors on the north: the first for the apparatus, the second for the cold. Under the paint it still says HAMS.", [0.95, 0.1]),
      wheel: said("A spare wheel", "It has been round. There's mud on it, and a leaf.", [0.9, 0.15]),
      lamp,
    },
  },
  committee: {
    about: "A long thin room, with a long thin table in it. They've had the hall cut in two.",
    parts: {
      panel: said("The panelling", "Oak, as high as your shoulder. The rest is leaning in the corner, for when they can afford it.", [0.8, 0.1]),
      settle: said("Half a settle", "It goes into the wall, and doesn't come out. There are two and a half carved places on this side.", [0.45, 0.3]),
      table: said("The table", "Seven names, on seven cards. In the minutes it says that there are seven members, and that all eight were present.", [0.75, 0.2]),
      hatch: said("A bell push", "For calling whoever is waiting in the Crossing. It has been worn quite hollow, and there's a cushion for the thumb.", [0.9, 0.1]),
      lamp,
    },
  },
  reading: {
    about: "Shelves from one end to the other, and three books.",
    parts: {
      shelves: said("Three books", "One is about doors, and one is about hats. The third is blank, with a ticket in it. It's due back in 1937.", [0.12, 0.2]),
      hearth: { name: "A hearth, bricked up", say: { warm: "You put your hand flat on the bricks. They're warm. Somebody has lit the fire underneath, and by the feel of it, it was you.", cold: "Bricked up in a hurry, to save coal. The bricks are cold. The chimney must still be there behind them." }, mark: [0.9, 0.12] },
      ladder: said("A ladder", "It rolls. It hasn't got the hang of where you're going to look, and has to be asked.", [0.8, 0.1]),
      chair: said("An armchair", "Pencilled on the arm: good light until seven, and then try the Smoking Room.", [0.9, 0.12]),
      lamp,
    },
  },
  apparatus: {
    about: "A bench and a desk, pushed together until they gave in.",
    parts: {
      pegs: said("Five pegs", "The chain, the level, the staff and the pen all have labels. The first peg has only a loop of string, and a clean place on the wall the length of a pencil.", [0.95, 0.12]),
      theodolite: said("Something under a cloth", "The theodolite, looking at itself in a shaving mirror. A card says: Results so far, encouraging.", [0.25, 0.3]),
      desk: said("A page on the desk", "“Matter remembers how it was arr”, and then a ring, from the foot of a glass.", [0.9, 0.12]),
      cupboard: said("A cupboard in the wall", "Two glasses. It's six years early for the sherry.", [0.9, 0.1]),
      lamp,
    },
  },
  cold: {
    about: "Ice, stacked to the ceiling, and your own breath in front of you.",
    parts: {
      safe: said("The old safe", "The same wire door. There's a block of ice behind it with a daisy frozen in the middle.", [0.9, 0.12]),
      hams: said("Three hooks", "One ham is left. It has been cut from by seven people, and then by one.", [0.9, 0.2]),
      wall: said("The far wall", "Somebody has painted a corridor on it, with a door at the end. It's very good. You had put your hand out before you were sure.", [0.9, 0.08]),
      crock: said("A crock of flour", "The very small house has had another floor put on.", [0.85, 0.15]),
      lamp,
    },
  },
  smoking: {
    about: "Armchairs, and a blue haze with nobody under it.",
    parts: {
      chairs: said("Seven armchairs", "All in a row to face the west, like a train. There's a footstool at the end that somebody has been making do with.", [0.42, 0.18]),
      window: said("The west window", "It's sunset out there. It has been for some time. You get the feeling that it was ordered.", [0.9, 0.12]),
      painting: said("A painting", "The front door in the field. Seven are having a picnic now, and one has gone to put a hand to the letter flap.", [0.95, 0.1]),
      seal: said("An ashtray on a stand", "It was the brass seal. WHAT IS IT THE DOOR OF? it says, round the rim, and somebody has put a cigar out on the door.", [0.9, 0.1]),
      lamp,
    },
  },
  copying: {
    about: "A great bare room full of daylight, and one table, pushed up against as much of it as will fit.",
    parts: {
      table: said("The table", "One sheet, pinned over another. He has gone round every line of it in black, and round a hair, and round a crumb, to be on the safe side.", [0.85, 0.12]),
      floor: said("The floor", "Chalked from wall to wall, once. A patch has been scrubbed clean, just the size of the table.", [0.5, 0.93]),
      basket: said("A wastepaper basket", "Nine drawings of a chair, screwed up very small. You flatten them all out. None of them is a copy of anything.", [0.9, 0.12]),
      windows: said("The windows", "Two on the north, and one on the east. He has drawn a road out there, and then rubbed it out, as nobody had asked for one.", [0.12, 0.3]),
      lamp,
    },
  },
  space: {
    about: "A door on every side. There's no lamp and no window, and it's light all the same, as paper is.",
    glows: true,
    parts: {
      chair: {
        name: "A chair", document: "space-card", mark: [0.9, 0.1],
        cases: [
          { when: { all: [{ knows: "space-card" }, { kept: "plate" }] }, document: null, say: "The card, and a clean square of seat where the plate was. You have it with you. A house is always drawn on the one before it, and you have a house.", reads: "space-card", keeps: "plate" },
          { when: { knows: "space-card" }, document: null, say: "There's a plate under the card. XLII. It's quite new, and there's no name on it. Two squares are in ink. The rest is in pencil, three ways, one over the other.", reads: "space-card", keeps: "plate" },
        ],
      },
      floor: said("The floor", "You can hear humming, under the boards. It stops when you do, and goes on when you turn away.", [0.9, 0.2]),
    },
  },
};
