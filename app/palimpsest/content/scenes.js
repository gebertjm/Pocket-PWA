// What is in each room. `parts` are named in the room's drawing
// (scenes/<plate>.js). Nearer things come after what is behind them, because
// the later one takes the tap where two overlap. A part has words, or a
// document to open, or a puzzle's board. `say` may depend on the room:
// { warm, cold } or { powered, dead }. `cases` change a part: the first whose
// `when` holds (engine/rules.js) is laid over it.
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
      letter: { name: "A letter on the desk", document: "commission", mark: [0.12, 0.1] },
      survey: { name: "A drawing pinned to the desk", document: "survey-1941" },
      brochure: { name: "A rack of brochures", document: "brochure" },
      radiator,
      lamp,
      compass: { name: "A compass in the floor", say: "Brass, let into the tiles. North is straight ahead.", mark: [0.96, 0.2] },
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
      keys: { name: "The key board", say: "Seven hooks, six keys. Each handle is cut to a shape. The seventh hook has no key and no label, and it's worn bright." },
      radiator,
      drawer: { name: "A drawer", say: "Locked. There's no keyhole.", mark: [0.9, 0.6] },
      card: { name: "A card in the porter's hand", document: "porter-card" },
      lamp,
    },
  },
  refectory: {
    about: "One long table, laid for supper.",
    parts: {
      list: { name: "A list by the kitchen hatch", document: "meal-list" },
      radiator,
      places: { name: "The places at the table", say: "Five places, five cards. Four of the napkins have been used. The fifth has never been unfolded.", mark: [0.93, 0.8] },
      tureen: { name: "The tureen", say: "Soup, and it's hot. You feel steadier for it.", mark: [0.5, 0.1] },
      lamp,
    },
  },
  records: {
    about: "Paper from floor to ceiling. The only door is behind you.",
    parts: {
      radiator,
      shelves: { name: "The shelves", say: "Box files, one shelf for every year from 1924. You'd need a month.", mark: [0.75, 0.12] },
      lamp,
      pad: { name: "A pad of slips", say: "Requisition slips. You took the top one when the room came back.", mark: [0.5, 0.6] },
      ledger: { name: "The stores ledger", document: "stores-ledger", mark: [0.1, 0.3] },
      letter: { name: "A letter, folded once", document: "ellery-letter", mark: [0.9, 0.2] },
      platebook: { name: "A book of photographs taken", document: "plate-book", mark: [0.6, 0.1] },
    },
  },
};
