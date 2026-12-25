// SPOILERS. Stop here if you mean to play this: below is the answer.
//
//
//
//
//
//
//
//
//
//
// Where each room really stood. A lay is true when its cells, doors and
// windows match one of these, whichever turn it took to get there. Each has a
// name of its own for the save; don't change one once released.
export const TRUTH = {
  1941: {
    "passage-south": { plate: "passage", at: [2, 1], turn: 0 },
    "passage-north": { plate: "passage", at: [2, 3], turn: 2 },
    crossing: { plate: "crossing", at: [1, 3], turn: 0 },
    furnace: { plate: "furnace", at: [0, 2], turn: 0 },
    dynamo: { plate: "dynamo", at: [1, 1], turn: 0 },
    lodge: { plate: "lodge", at: [1, 0], turn: 0 },
    refectory: { plate: "refectory", at: [3, 1], turn: 0 },
    drawing: { plate: "drawing", at: [3, 0], turn: 0 },
    laboratory: { plate: "laboratory", at: [3, 3], turn: 0 },
    darkroom: { plate: "darkroom", at: [4, 5], turn: 0 },
    records: { plate: "records", at: [0, 4], turn: 0 },
    twelfth: { plate: "twelfth", at: [2, 5], turn: 0 },
    yard: { plate: "yard", at: [0, 0], turn: 0 },
  },
  "1941-annexe": {
    "crossing-gate": { plate: "crossing", at: [1, 1], turn: 0 },
    "crossing-middle": { plate: "crossing", at: [2, 1], turn: 0 },
    "crossing-end": { plate: "crossing", at: [2, 4], turn: 0 },
    "passage-annexe": { plate: "passage", at: [2, 2], turn: 0 },
    pump: { plate: "pump", at: [0, 2], turn: 0 },
    glasshouse: { plate: "glasshouse", at: [0, 4], turn: 0 },
    loft: { plate: "loft", at: [3, 1], turn: 0 },
    fan: { plate: "fan", at: [4, 0], turn: 0 },
    size: { plate: "size", at: [2, 0], turn: 0 },
    rags: { plate: "rags", at: [0, 0], turn: 0 },
    infirmary: { plate: "infirmary", at: [4, 2], turn: 0 },
    model: { plate: "model", at: [3, 4], turn: 0 },
    listening: { plate: "listening", at: [2, 5], turn: 0 },
    vat: { plate: "vat", at: [1, 2], turn: 0 },
  },
  1937: {
    "old-crossing-west": { plate: "crossing", at: [1, 1], turn: 0 },
    "old-crossing-middle": { plate: "crossing", at: [2, 1], turn: 0 },
    "old-crossing-east": { plate: "crossing", at: [3, 1], turn: 0 },
    "old-passage-south": { plate: "passage", at: [4, 1], turn: 2 },
    "old-passage-north": { plate: "passage", at: [4, 3], turn: 2 },
    "old-study": { plate: "study", at: [3, 3], turn: 0 },
    "old-kitchen": { plate: "kitchen", at: [0, 0], turn: 0 },
    "old-waiting": { plate: "waiting", at: [3, 0], turn: 0 },
    "old-library": { plate: "library", at: [0, 1], turn: 0 },
    "old-music": { plate: "music", at: [2, 2], turn: 0 },
    "old-telephone": { plate: "telephone", at: [1, 2], turn: 0 },
    "old-boardroom": { plate: "boardroom", at: [1, 3], turn: 0 },
    "old-tracing": { plate: "tracing", at: [3, 5], turn: 0 },
  },
  1924: {
    "early-crossing": { plate: "crossing", at: [2, 1], turn: 0 },
    "early-passage": { plate: "passage", at: [2, 4], turn: 2 },
    "early-stair": { plate: "stair", at: [1, 0], turn: 0 },
    "early-clock": { plate: "clockroom", at: [3, 0], turn: 0 },
    "early-field": { plate: "field", at: [0, 1], turn: 0 },
    "early-shed": { plate: "cartshed", at: [3, 1], turn: 0 },
    "early-hearth": { plate: "hearth", at: [0, 2], turn: 0 },
    "early-instruments": { plate: "instruments", at: [3, 2], turn: 0 },
    "early-pantry": { plate: "pantry", at: [4, 2], turn: 0 },
    "early-parlour": { plate: "parlour", at: [0, 4], turn: 0 },
    "early-drafting": { plate: "drafting", at: [3, 4], turn: 0 },
    "early-middle": { plate: "middle", at: [2, 2], turn: 0 },
    "west-garden": { plate: "garden", at: [0, 0], turn: 0 },
    "east-garden": { plate: "garden", at: [4, 0], turn: 0 },
  },
  // Nothing ever stood on the last one.
  new: {},
};
