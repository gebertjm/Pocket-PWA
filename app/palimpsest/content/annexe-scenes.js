// What is in each room of the second ground, as in scenes.js. Its Passages and
// Crossings are drawn as they are on the first, with words of their own.
import { SCENES } from "./scenes.js";

const lamp = { name: "The lamp", say: "An oil lamp, burning low. There was never any wiring out here." };
const unlit = { name: "The lamp", say: "They hung it for the day the wires came. The wires never came." };

export const ANNEXE_SCENES = {
  gatehouse: {
    about: "A counter, a kettle, and the gate on your left.",
    glows: true,
    parts: {
      gate: { name: "The gate", say: "Iron, and locked, with a gap under it. Beyond the bars there's only grass.", mark: [0.75, 0.2] },
      shoes: { name: "Shoes by the gate", say: "One pair of men's boots, dry. Fenn's, by the size of them.", mark: [0.8, 0.2], cases: [{ when: { solved: "rest" }, say: "Fenn's boots, dry. Beside them a small pair of shoes, wet through." }] },
      letter: { name: "A letter on the counter", document: "annexe-letter", mark: [0.15, 0.1], cases: [{ when: { solved: "rest" }, document: "annexe-reply" }] },
      book: { name: "The gate book", document: "gate-book", mark: [0.9, 0.1] },
      register: { name: "A list on the wall", document: "annexe-register" },
      kettle: { name: "The kettle", say: "Just off the boil. There are two cups out, and one has been used.", mark: [0.9, 0.1] },
      form: {
        name: "A form under the gate", gone: true, board: "rest", mark: [0.9, 0.15],
        cases: [{ when: { solved: "rest" } }, { when: { all: [{ knows: "lifted-sheet" }, { attested: "vat" }] }, gone: false }],
      },
      lamp,
    },
  },
  passage: {
    about: "A corridor like the others. You could swear it was the same one.",
    parts: {
      notice: { name: "A fire notice", document: "annexe-notice" },
      buckets: { name: "Fire buckets", say: "Three, full of sand. There's a cigarette end in the last one. It's the same brand.", mark: [0.95, 0.1] },
      floor: { name: "The floor", say: "Worn hollow down the middle, by feet that turned round at the end and came back.", mark: [0.75, 0.15] },
      lamp: unlit,
    },
  },
  crossing: {
    about: "Four doors. It smells of wet cloth.",
    parts: {
      signs: SCENES.crossing.parts.signs,
      patch: SCENES.crossing.parts.patch,
      lamp: unlit,
    },
  },
  pump: {
    about: "A stone floor, a beam engine, and a smell of rivers.",
    parts: {
      card: { name: "A card on the wall", document: "pump-log" },
      engine: { name: "The pump", say: "A beam as long as a boat, at rest.", mark: [0.8, 0.12], cases: [{ when: { solved: "pump" }, say: "The beam goes up and comes down, and the floor goes with it a little." }] },
      wheels: { name: "Three wheels on a chain", board: "pump", intro: "Three iron wheels, and one chain round them all.", mark: [0.9, 0.12] },
      well: { name: "The well", say: "A stone ring, knee high, with a grating over it. It was here before the room was.", mark: [0.85, 0.15] },
      lamp,
    },
  },
  fan: {
    about: "One wall is a fan. It's turning.",
    parts: {
      fan: { name: "The fan", say: "Eight blades, slow enough to count. Nothing is driving it that you can find.", mark: [0.85, 0.15] },
      cowl: { name: "A duct in the ceiling", say: "It goes up to an iron hood on the roof. You've seen the hood.", mark: [0.9, 0.3] },
      card: { name: "A card on a string", document: "fan-card", mark: [0.95, 0.7] },
      oil: { name: "An oil can", say: "Full. The fan has never needed any.", mark: [0.9, 0.2] },
      lamp,
    },
  },
  glasshouse: {
    about: "Glass on two sides, and three long beds.",
    parts: {
      vine: { name: "A vine", say: { wet: "It has put out a leaf since you came in.", dry: "Grey, and brittle. It has hold of the glazing bars and won't let go." }, mark: [0.6, 0.25] },
      card: { name: "A card on a cane", document: "glasshouse-card" },
      bed: {
        name: "An empty bed", accepts: "cress", mark: [0.85, 0.15],
        say: { wet: "Black earth, raked flat. It's wet, and the wet is coming up from underneath.", dry: "Raked flat, and as dry as flour. Someone meant to sow it." },
        cases: [{ when: { solved: "cress" }, name: "The bed of cress", document: "cress", say: null, accepts: null }],
      },
      can: { name: "A watering can", say: "It has a hole in it. It has a label on it saying so.", mark: [0.9, 0.2] },
      lamp,
    },
  },
  infirmary: {
    about: "Two beds, made up tight. You feel steadier for sitting on one.",
    parts: {
      beds: { name: "The beds", say: "White iron. The blanket on the nearer one has a dip in it, where someone was told to sit and did, for a moment.", mark: [0.9, 0.2] },
      book: { name: "The Infirmary's book", document: "infirmary-book", mark: [0.9, 0.1] },
      cabinet: { name: "A glass cabinet", say: "Lint, iodine, and a jar of thermometers, all agreeing.", mark: [0.9, 0.08] },
      index: { name: "A card index", say: "A long narrow drawer of cards. It ought to be patients. It's rooms.", take: "index", mark: [0.9, 0.1], cases: [{ when: { has: "index" }, gone: true }] },
      broth: { name: "A bowl of broth", say: "Untouched. It's salty enough to float an egg.", mark: [0.9, 0.1] },
      lamp,
    },
  },
  rags: {
    about: "Sacks to the ceiling, and a table with a blade set in it.",
    parts: {
      sacks: { name: "The sacks", say: "Linen, mostly. In one there's a corner of tracing cloth with half a door drawn on it.", mark: [0.8, 0.12] },
      book: { name: "The rag book", document: "rag-book", mark: [0.9, 0.1] },
      blade: { name: "The blade", say: "Set upright in the table, to pull rags across. It's clean.", mark: [0.9, 0.1] },
      stamp: { name: "A rubber stamp", say: "WITHDRAWN, on a turned wooden handle. For plans that had gone out of date, before they went in the sack.", take: "stamp", mark: [0.9, 0.1], cases: [{ when: { has: "stamp" }, gone: true }] },
      seeds: { name: "A paper packet", say: "CRESS, in violet ink. Under that: For Nan, to sow wherever you like. L.H.", take: "seeds", mark: [0.9, 0.1], cases: [{ when: { any: [{ has: "seeds" }, { solved: "cress" }] }, gone: true }] },
      lamp,
    },
  },
  size: {
    about: "A copper on a low flame, and a bed made up beside it.",
    glows: true,
    parts: {
      jars: { name: "Five jars", board: "size", intro: "Five jars on a shelf, to be used from left to right. Somebody has dusted, and put them back anyhow.", mark: [0.02, 0.05] },
      card: { name: "A card by the stove", document: "size-card" },
      pot: { name: "The copper", say: "It spits when you come near. Whatever is in there went in the wrong way round.", mark: [0.1, 0.5], cases: [{ when: { solved: "size" }, say: "Clear, and as thick as honey. It would do for a hundred sheets." }] },
      inks: { name: "A stained card", document: "ink-test" },
      bed: { name: "A camp bed", say: "Slept in. The pillow is at the end that faces the pot.", mark: [0.8, 0.15] },
      tap: { name: "A copper tap", say: "Polished with use. You've seen it before, out in the grass.", mark: [0.9, 0.2] },
      book: { name: "The size book", gone: true, document: "size-log", mark: [0.9, 0.1], cases: [{ when: { solved: "size" }, gone: false }] },
      lamp,
    },
  },
  loft: {
    about: "Three bays long, and hung with line from end to end.",
    parts: {
      lines: { name: "The lines", say: { aired: "All the pegs are swinging the same way.", still: "Not a peg is moving." }, mark: [0.5, 0.1] },
      blotter: { name: "Something pegged up", document: "blotter", mark: [0.9, 0.1] },
      hook: {
        name: "An empty line", accepts: "hang", say: "Room for one sheet, between two pegs.", mark: [0.9, 0.15],
        cases: [{ when: { solved: "hang" }, name: "A sheet, dry", document: "lifted-sheet", say: null, accepts: null }],
      },
      mould: { name: "A paper mould", say: "A wooden frame with a floor of fine brass wire. You dip it in a vat, and lift.", take: "mould", mark: [0.9, 0.12], cases: [{ when: { has: "mould" }, gone: true }] },
      lamp,
    },
  },
  model: {
    about: "A table the size of a room, and the Annexe on it, with its roof off.",
    parts: {
      model: { name: "The model", board: "model", intro: "The Annexe, in card, on the night of the 2nd of March. Five figures have been stood about in it, by somebody who was only tidying.", mark: [0.9, 0.12] },
      drawer: { name: "A drawer under the model", gone: true, document: "surveys", mark: [0.9, 0.3], cases: [{ when: { solved: "model" }, gone: false }] },
      house: { name: "A second model, covered", say: "You lift the cloth. It's the house, all in card, down to the coat hooks. One window has a figure at it, waving.", mark: [0.85, 0.12] },
      cylinder: { name: "A cardboard box", say: "A wax cylinder. On the lid: Left running, 2 March. Whose turn was it?", take: "wax", mark: [0.9, 0.1], cases: [{ when: { any: [{ has: "wax" }, { solved: "cylinder" }] }, gone: true }] },
      lamp,
    },
  },
  listening: {
    about: "Felt on the walls, felt on the floor. The door is behind you.",
    parts: {
      card: { name: "A card", document: "listening-card" },
      machine: {
        name: "The machine", accepts: "cylinder", mark: [0.85, 0.12],
        say: { aired: "A horn, a needle and a crank. With your ear to the horn you can hear the fan.", still: "A horn, a needle and a crank. There's nothing on it. The quiet is so thick that you can hear your collar." },
        cases: [{ when: { solved: "cylinder" }, name: "The machine, run down", document: "cylinder", say: null, accepts: null }],
      },
      shelf: { name: "A shelf of cylinders", say: "Labelled by what isn't on them: No rain. No footsteps. Nobody at the door.", mark: [0.9, 0.12] },
      stool: { name: "A stool", say: "Its feet are in little felt socks.", mark: [0.9, 0.2] },
      lamp,
    },
  },
  vat: {
    about: "Stone, and wet, and very quiet. The tap has been turned off.",
    parts: {
      vat: { name: "The vat", accepts: "lift", say: { wet: "Grey water, and pulp turning over in it, slowly. There's a tinge of violet along one side.", dry: "It has sunk to a grey cake, with a violet edge." }, mark: [0.7, 0.05], cases: [{ when: { solved: "lift" }, accepts: null, say: "Clear water." }] },
      wrapper: { name: "Brown paper on the floor", say: "A wrapper. NOT TO BE WETTED, in red, twice. It was folded with the writing on the inside.", mark: [0.9, 0.1] },
      knife: { name: "A drawing knife", say: "Laid down with care, well away from the edge.", mark: [0.9, 0.2] },
      glasses: { name: "A pair of spectacles", say: "Folded, on the rim. There's a thumbprint on one lens, and it's red.", mark: [0.9, 0.1] },
      supper: { name: "A plate under a cloth", say: "Lamb, two potatoes. She had brought it with her. It's still hot.", mark: [0.9, 0.12] },
      lamp,
    },
  },
};
