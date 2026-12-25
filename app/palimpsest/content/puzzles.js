// SPOILERS: how each puzzle is solved. engine/puzzles.js says how they run,
// and engine/rules.js which conditions there are.
//   room     where it is
//   panel    for steps: the switches of its board, each down in some states
//   dial     a needle, from 0 to 1 by state, that moves only when `when` holds
//   uses     what the player has to have learned; a document `teaches` it
// Nothing here can be used up or spoiled: a wrong move only goes back a step.
export const PUZZLES = {
  dynamo: {
    room: "dynamo",
    scope: "forever",
    uses: ["warmth", "switches"],
    start: "idle",
    end: "running",
    panel: [
      { on: "main", name: "Main", down: ["main", "running"] },
      { on: "lamps", name: "Lamps", down: ["running"] },
      { on: "field", name: "Field", down: ["field", "main", "running"] },
    ],
    dial: { name: "Volts", when: { warm: "dynamo" }, at: { idle: 0, field: 0.45, main: 0.7, running: 0.82 } },
    steps: ["field", "main", "lamps"].flatMap((on) => [
      { from: "running", on, when: { warm: "dynamo" }, say: "It's running. Best leave it be." },
      { from: "running", on, say: "The switches are set. All it wants now is heat." },
      { on, when: { not: { warm: "dynamo" } }, to: "idle", say: "The switch closes on nothing, and drops open again. The needle doesn't stir." },
      ...{
        field: [{ from: "idle", on, to: "field", say: "The needle climbs and steadies. Something inside the casing starts to hum." }, { from: "field", on, to: "idle", say: "You open it again, and the needle sinks." }],
        main: [{ from: "field", on, to: "main", say: "A heavy clunk. The flywheel takes the strain, slows, and picks up again." }, { from: "main", on, to: "field", say: "You open it again. The flywheel runs light." }],
        lamps: [{ from: "main", on, to: "running", say: "Overhead the lamp comes up, orange and then white. The switches stay where you put them." }],
      }[on],
      { on, to: "idle", say: "A blue flash, and all three switches spring open. The needle falls to nothing." },
    ]),
  },
};

// Things that can be picked up, and carried until the expedition ends.
export const ITEMS = {};
