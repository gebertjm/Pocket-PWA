// SPOILERS. Shutting down the three machines that take more than one move to
// start. They're written as the game writes its own (content/puzzles.js), so the
// engine can work them as they stand. When a machine is shut, its room goes.

const FLASH = "A blue flash, and all three switches slam shut again. The needle swings back to where it was.";
const BOUNCE = "There's nowhere for the water to go. The chain jumps out of your hand, and the wheels run back.";

export const MACHINES = {
  // It was started field, main, lamps. Going straight back the way it came doesn't
  // do: with the lamps off it runs away, and the main can't be opened on that.
  dynamo: {
    card: "To whoever has the shovel, going the other way. / Lamps first. You'll have to do the rest by feel. / Never open the main with the needle in the red. She'll shut the lot in your face. / It's the field that keeps her up.",
    start: "running", end: "stopped",
    panel: [
      { on: "main", name: "Main", down: ["running", "racing", "sinking"] },
      { on: "lamps", name: "Lamps", down: ["running"] },
      { on: "field", name: "Field", down: ["running", "racing"] },
    ],
    dial: { name: "Volts", at: { running: 0.82, racing: 1, sinking: 0.3, stopped: 0 } },
    steps: [
      { from: "running", on: "lamps", to: "racing", say: "Every lamp in the house goes out. The casing begins to whine, and the needle climbs into the red." },
      { from: "running", on: "main", say: FLASH },
      { from: "running", on: "field", say: FLASH },
      { from: "racing", on: "main", to: "running", say: FLASH },
      { from: "racing", on: "lamps", to: "running", say: "You close it again. The lamps come up, and the whine drops to a hum." },
      { from: "racing", on: "field", to: "sinking", say: "The whine runs down the scale like somebody going downstairs. The needle comes out of the red, and keeps coming." },
      { from: "sinking", on: "field", to: "racing", say: "You close it again, and off she goes." },
      { from: "sinking", on: "lamps", to: "running", say: FLASH },
      { from: "sinking", on: "main", to: "stopped", say: "A heavy clunk, and that's all. The flywheel goes round a few more times for the look of it. You had stopped hearing it days ago, and now you hear that it isn't there." },
    ],
  },
  // The same three wheels on the same chain. All three are to be shut, but never
  // all at once, and never the main while the draw is open.
  pump: {
    card: "To shut her. / The same chain, and the wheels go as they always went. / Not all three together. Water doesn't stop because you'd like it to. / And never the main shut with the draw open, or it has nowhere to go but up. / All three shut, and you'll hear the well go back to sleep.",
    start: "111", end: "000",
    panel: [["left", "Draw", 0], ["middle", "Prime", 1], ["right", "Main", 2]].map(([on, name, bit]) => ({ on, name, down: Array.from({ length: 8 }, (_, n) => n.toString(2).padStart(3, "0")).filter((s) => s[bit] === "1") })),
    steps: Object.entries({ left: 0b110, middle: 0b111, right: 0b011 }).flatMap(([on, bits]) => Array.from({ length: 7 }, (_, k) => k + 1).map((n) => {
      const [from, to] = [n, n ^ bits].map((x) => x.toString(2).padStart(3, "0"));
      if ((to[0] === "1" && to[2] === "0") || (from === "111" && to === "000")) return { from, on, say: BOUNCE };
      return { from, on, to, say: to === "000" ? "The last wheel goes home. Under the floor something coughs, and settles, and a long way down the well closes over." : "The chain goes round. The pump changes its mind about something, and carries on." };
    })),
  },
  // It was laid damper, paper, sticks, match. It goes out from the top down, and
  // the damper is last.
  fire: {
    card: "How to put this fire out. / Never with water. The brick would go off like a gun. / Never shut the damper on anything that's showing. You'd smoke the house. / Ash lies on embers. It won't lie on flames. / It will tick for an hour. That's only the chimney saying goodnight. / H.L.",
    start: "lit", end: "out",
    choices: [["damper", "Push the damper in"], ["rake", "Rake it apart"], ["ash", "Shovel ash on it"], ["water", "Pour on the bucket"]],
    steps: [
      { on: "water", say: "You lift the bucket, and the bricks tick at you. You put it down again." },
      { from: "lit", on: "rake", to: "raked", say: "It falls into three pieces, and none of them is enough for a flame. They lie there and glow." },
      { from: "lit", on: "ash", say: "The ash goes up the chimney with the sparks." },
      { from: "lit", on: "damper", say: "Smoke rolls out over your shoes. You pull the damper open, and stand in the doorway for a bit." },
      { from: "raked", on: "rake", to: "lit", say: "You rake it together again. It catches at once, as if it had only been resting." },
      { from: "raked", on: "damper", say: "It isn't much smoke, but it's all of it. You pull the damper open again." },
      { from: "raked", on: "ash", to: "banked", say: "It goes over them like a blanket. The light on the ceiling goes out." },
      { from: "banked", on: "ash", say: "They're covered." },
      { from: "banked", on: "rake", to: "raked", say: "You turn them up again. They're still red underneath." },
      { from: "banked", on: "damper", to: "out", say: "It shuts with a sigh, and brings down a little soot. The bricks begin to tick." },
    ],
  },
};
