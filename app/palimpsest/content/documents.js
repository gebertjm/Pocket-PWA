// Everything the player can read: at most 120 words each. `lines` are
// paragraphs; `picture` names a drawing in scenes/pictures.js.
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
      "Twelve lines. One has been ruled out, hard enough to mark the paper.",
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
};
