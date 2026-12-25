// What is in each room. `parts` are named in the room's drawing
// (scenes/<plate>.js). Nearer things come after what is behind them, because
// the later one takes the tap where two overlap. A part has words, or a
// document to open, or a puzzle's board. `say` may depend on the room:
// { warm, cold } or { powered, dead }. `cases` change a part: the first whose
// `when` holds (engine/rules.js) is laid over it. `intro` is what a board says
// at first. `take` names something to pick up, `accepts` a puzzle that what you
// carry can be tried on, `choose` one whose choices are offered here, `reads` a
// document offered beside them, and `gone` a part that isn't there.
// `mark` puts the ring somewhere other than the top right of the part. Doors
// and windows are parts named door-0, window-0… in the order of the plate's
// own lists, and need no entry here; one that can't be seen isn't drawn.
// `glows`: the room lights itself.
const lamp = { name: "The lamp", say: { powered: "Lit. There's current in the walls.", dead: "Dead. The wires go into the walls, and nothing on the other side is making current." } };
const radiator = { name: "The radiator", say: { warm: "Warm. The pipes come through the wall from next door.", cold: "Stone cold. Nothing next door is heating it." } };

export const SCENES = {
  vestibule: {
    about: "The entrance hall. The front door is behind you, locked.",
    parts: {
      coat: { name: "A coat on the hooks", gone: true, say: "Heavy, and grey, with snow on the shoulders. The snow isn't melting.", mark: [0.9, 0.12], cases: [{ when: { solved: "entry" }, gone: false }] },
      letter: { name: "A letter on the desk", document: "commission", mark: [0.12, 0.1], cases: [{ when: { solved: "entry" }, document: "reply" }] },
      survey: { name: "A drawing pinned to the desk", document: "survey-1941", take: "survey", cases: [{ when: { has: "survey" }, gone: true }, { when: { solved: "entry" }, document: "survey-whole", take: null }] },
      brochure: { name: "A rack of brochures", document: "brochure" },
      radiator,
      lamp,
      compass: { name: "A compass in the floor", say: "Brass, let into the tiles. North is straight ahead.", mark: [0.96, 0.2] },
      // Once there is something to enter.
      form: {
        name: "A form under the door", gone: true, board: "entry", mark: [0.9, 0.15],
        cases: [{ when: { solved: "entry" } }, { when: { all: [{ knows: "struck-line" }, { attested: "twelfth" }] }, gone: false }],
      },
    },
  },
  passage: {
    about: "A long, narrow corridor.",
    parts: {
      notice: { name: "A fire notice", document: "fire-notice" },
      buckets: { name: "Fire buckets", say: "Three, full of sand. There's a cigarette end in the last one.", mark: [0.95, 0.1] },
      floor: { name: "The floor", say: "Worn hollow down the middle. Someone went up and down here every night for years.", mark: [0.75, 0.15] },
      lamp,
    },
  },
  crossing: {
    about: "Four doors, and hardly any wall between them.",
    parts: {
      signs: { name: "A number over the door", say: "Enamel, on a bracket. There's one over every door, for whatever is behind it. The ones over shut doors are blank.", mark: [1, 0.1] },
      patch: {
        name: "A patch in the wall", mark: [0.9, 0.12], take: "chisel",
        say: "There was a doorway here once, and somebody bricked it up. Their chisel is still on the ledge.",
        cases: [{ when: { has: "chisel" }, take: null, say: "There was a doorway here once, and somebody bricked it up." }],
      },
      lamp,
    },
  },
  drawing: {
    about: "Mr Wray's office. The windows are behind you.",
    parts: {
      rules: { name: "A list pinned to the wall", document: "office-rules" },
      chest: { name: "A plan chest", say: "Thirteen shallow drawers, numbered. XI is empty. XII won't open, and when you look again you can't find it.", mark: [0.9, 0.12] },
      register: { name: "A register", document: "register", mark: [0.12, 0.2] },
      paperweight: { name: "A paperweight", say: "Solid brass, in the shape of a small house. It's holding down a stack of tracing linen.", take: "paperweight", mark: [0.85, 0.15], cases: [{ when: { has: "paperweight" }, gone: true }] },
      square: { name: "A set square", say: "Left lying across a sheet with nothing drawn on it.", mark: [0.85, 0.3] },
      lamp,
    },
  },
  furnace: {
    about: "Bricks, coal and a low roar. It was alight when the room came back.",
    glows: true,
    parts: {
      card: { name: "A card nailed to the wall", document: "stoker-card" },
      furnace: { name: "The furnace", say: "Burning well. You haven't seen anyone feed it.", mark: [0.9, 0.3] },
      flue: { name: "The flue", say: "Stone, where the walls are brick. The walls were built round it, and not the other way about.", mark: [0.9, 0.12] },
      coal: { name: "The coal", say: "A week's worth. The shovel's handle is worn to one person's grip.", mark: [0.45, 0.72] },
      lamp,
    },
  },
  dynamo: {
    about: "Half the room is machine.",
    parts: {
      board: { name: "The switchboard", board: "dynamo", mark: [0.94, 0.06] },
      gloves: { name: "A pair of gloves", say: "Rubber, on a nail by the board. One is scorched right across the palm." },
      pipe: { name: "The steam pipe", say: { warm: "Too hot to hold. It comes in through the wall.", cold: "Cold. There's no steam in it." }, mark: [0.7, 0.35] },
      dynamo: {
        name: "The dynamo", mark: [0.72, 0.2],
        say: "Iron and copper, and taller than you are. It isn't turning.",
        cases: [{ when: { powered: "dynamo" }, say: "Turning, so evenly that you feel it in the floor before you hear it." }],
      },
      plate: { name: "The maker's plate", say: "Polished every day for years, until only two words are left: FIELD FIRST.", mark: [0.95, 0.1] },
      lamp,
    },
  },
  lodge: {
    about: "The night porter's room. The chair is pushed back from the counter.",
    parts: {
      keys: { name: "The key board", board: "keys", intro: "Seven hooks, six keys. Each handle is cut to a shape." },
      radiator,
      drawer: { name: "A drawer", say: "Locked. There's no keyhole.", mark: [0.9, 0.6], cases: [{ when: { solved: "keys" }, name: "The open drawer", say: null, document: "rounds-log" }] },
      card: { name: "A card in the porter's hand", document: "porter-card" },
      lamp,
    },
  },
  refectory: {
    about: "One long table, laid for supper.",
    parts: {
      list: { name: "A list by the kitchen hatch", document: "meal-list" },
      radiator,
      places: { name: "The places at the table", board: "seats", intro: "Five places, and a card at each. Somebody has muddled them. Four of the napkins have been used, and one has never been unfolded.", mark: [0.93, 0.8] },
      tureen: { name: "The tureen", say: "Soup, and it's hot. You feel steadier for it.", mark: [0.5, 0.1] },
      lamp,
    },
  },
  laboratory: {
    about: "No windows, and a smell of vinegar.",
    parts: {
      board: { name: "A blackboard", say: "Chalk, half rubbed out: a square, an arrow, the same square again. Under it: Does it matter who holds the pen?" },
      jars: { name: "A shelf of jars", say: "Sand, sugar, iron filings. In each, the stuff has settled in the shape of some other jar.", mark: [0.9, 0.2] },
      cupboard: { name: "A small door in the wall", gone: true, document: "hale-note", mark: [0.28, 0.5], cases: [{ when: { hides: ["laboratory", 2, "W"] }, gone: false }] },
      lamp,
      benchlamp: { name: "A lamp with purple glass", accepts: "lamp", say: { powered: "It throws a violet light on the bench. Your cuffs shine, and so does the dust. Something could be laid under it.", dead: "It hangs over the bench with nothing under it. Dead." }, mark: [0.85, 0.3], cases: [{ when: { solved: "lamp" }, name: "The survey, under the lamp", say: null, document: "struck-line", accepts: null }] },
      rack: { name: "A drying rack", say: "One glass plate, in a sleeve of black paper. On it, in pencil: not yet developed.", take: "negative", cases: [{ when: { has: "negative" }, say: "Empty now.", take: null }], mark: [0.85, 0.15] },
    },
  },
  twelfth: {
    about: "A desk, a stool, one tall window. Somebody has just been sitting here.",
    parts: {
      view: { name: "What's outside", say: "Snow, in patches, and dusk. Some way off stands a camera on its legs, with nobody behind it.", mark: [0.9, 0.1] },
      sand: { name: "Two trays of sand", say: "A line has been drawn across one with a finger. The same line has come up in the other.", mark: [0.95, 0.1] },
      lamp,
      supper: { name: "A supper tray", say: "Under the cover: lamb, two potatoes, no fork. It's still hot.", mark: [0.9, 0.15] },
      table: { name: "An old drawing", board: "study", intro: "The sheet of 1937, ruled like yours, a square to a bay. It's bare but for one loose plate: XI, with a cupboard in its wall.", mark: [0.62, 0.12] },
      note: { name: "A note pinned beside it", document: "sarr-note", mark: [0.2, 0.2] },
      pen: { name: "A pen and a bottle", say: "A ruling pen, laid across a bottle of violet ink. The ink on the nib is wet.", mark: [0.9, 0.1] },
    },
  },
  darkroom: {
    about: "Hardly wider than your arms. The door is behind you.",
    parts: {
      line: { name: "A line with pegs", say: "Nothing is hanging on it.", mark: [0.97, 0.3], cases: [{ when: { solved: "develop" }, name: "A print, drying", say: null, document: "photo-north", mark: [0.25, 0.15] }] },
      clock: { name: "A clock", say: "Its hands are painted to glow. It has stopped at ten to six." },
      bottles: { name: "The bottles", say: "Developer, stop, fixer, in Dr Ellery's square capitals. All three are full.", mark: [0.04, 0.55] },
      trays: { name: "Three trays", accepts: "develop", say: "White enamel, in a row over the sink. They only want filling, and something to put in them.", mark: [0.93, 0.2] },
      lamp: { name: "The lamp", say: { powered: "Red glass. It gives just enough light to see your hands, and harms nothing.", dead: "Red glass, and no current." } },
      drain: { name: "A drain in the floor", say: "One slab of stone with a hole cut in it, worn as smooth as soap. The tiles were laid round it.", mark: [0.85, 0.2] },
    },
  },
  records: {
    about: "Paper from floor to ceiling. The only door is behind you.",
    parts: {
      radiator: { ...radiator, mark: [0.5, -0.12] }, // clear of the table in front of it
      shelves: { name: "The shelves", say: "Box files, one shelf for every year from 1924. You'd need a month.", mark: [0.75, 0.12] },
      lamp,
      pad: { name: "A pad of slips", say: "Requisition slips. You took the top one when the room came back.", mark: [0.5, 0.6] },
      ledger: { name: "The stores ledger", document: "stores-ledger", mark: [0.1, 0.3] },
      letter: { name: "A letter, folded once", document: "ellery-letter", mark: [0.9, 0.2] },
      platebook: {
        name: "A book of photographs taken", document: "plate-book", mark: [0.6, 0.1],
        // Once you have the photograph and haven't found its entry.
        cases: [{ when: { all: [{ knows: "photo-north" }, { not: { solved: "mount" } }] }, reads: "plate-book", document: null, choose: "mount", say: "Every photograph has its line in the book, and a space beside it. Yours belongs at one of them." }],
      },
    },
  },
};
