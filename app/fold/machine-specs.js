// The Springworks look's clockwork (1.19.0): the gears behind the Fold
// board. Shared by the art generator (scripts/fold-art.mjs, which draws the
// SVG files from these numbers) and the machine (machine.js, which meshes
// and turns them), so the teeth drawn are the teeth that mesh.
export const MODULE = 4; // tooth size, in art units: pitch radius = teeth * MODULE / 2

// Each gear: its file, its tooth count, its spokes and how far its art
// reaches (the viewBox half-width, in art units).
export const GEAR_SPECS = {
  great: { teeth: 64, spokes: 6, metal: "brass" },
  wheel: { teeth: 40, spokes: 5, metal: "brass" },
  third: { teeth: 24, spokes: 4, metal: "copper" },
  pinion: { teeth: 12, spokes: 0, metal: "steel" },
  escape: { teeth: 15, spokes: 5, metal: "steel", club: true },
};
export const GEAR_IDS = Object.keys(GEAR_SPECS);

export const pitchRadius = (teeth) => (teeth * MODULE) / 2;
export const outerRadius = (teeth) => pitchRadius(teeth) + MODULE;
// The art's half-width: the outer radius and a little room for shadow.
export const artHalf = (teeth) => outerRadius(teeth) + 3;
