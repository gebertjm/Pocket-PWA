// What is in each room. `parts` are named in the room's drawing
// (scenes/<plate>.js), in reading order. A part has words, or a document to
// open. `say` may depend on the room: { warm, powered } hold sentences for
// when it is and isn't. Doors are parts named door-0, door-1… in the order of
// the plate's doors, and need no entry here.
export const SCENES = {
  vestibule: {
    about: "The entrance hall. The front door is behind you, locked.",
    parts: {
      letter: { name: "A letter on the desk", document: "commission", mark: [0.12, 0.1] },
      survey: { name: "A drawing pinned to the desk", document: "survey-1941" },
      brochure: { name: "A rack of brochures", document: "brochure" },
      radiator: { name: "The radiator", say: { warm: "Warm. The pipes come through the wall from next door.", cold: "Stone cold. Nothing next door is heating it." } },
      lamp: { name: "The lamp", say: { powered: "Lit. There's current in the walls.", dead: "Dead. The wires go into the walls, and nothing on the other side is making current." } },
      compass: { name: "A compass in the floor", say: "Brass, let into the tiles. North is straight ahead.", mark: [0.96, 0.2] },
    },
  },
};
