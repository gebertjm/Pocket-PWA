// Replays for every campaign job (1.20.0): `win` finishes the job, `best`
// earns all three stars. Each is a list of turns, each turn a list of
// actions, then the turn is run. fold-campaign.test.js plays them; if the
// rules or a job change, play the job again rather than loosening the test.

const binder = (site, out, src = ["s01", "s02"]) => [["build", site, "binder"], ...src.map((s) => ["link", s, site]), ["link", site, out]];
const tuner = (site, from, out) => [["build", site, "tuner"], ["link", from, site], ["first", from, site], ["link", site, out]];

export const CAMPAIGN_SOLUTIONS = {
  p1: {
    // A Relay on the way costs the second star.
    win: [[["build", "s11", "binder"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["build", "s21", "relay"], ["link", "s11", "s21"], ["link", "s21", "s31"]], [], []],
    best: [binder("s11", "s31"), [], []],
  },
  p2: {
    // A second Binder for the Clinic: three parts.
    win: [binder("s11", "s30"), tuner("s22", "s11", "s33"), [...binder("s12", "s30")]],
    best: [binder("s11", "s30"), tuner("s22", "s11", "s33"), []],
  },
  p3: {
    // Leaving the Binder's old link to the Clinic: the Loom's Signals are turned away there.
    win: [binder("s11", "s30"), tuner("s22", "s11", "s32"), [["fold", ["s11", "s22"]]], binder("s12", "s30")],
    best: [binder("s11", "s30"), tuner("s22", "s11", "s32"), [["fold", ["s11", "s22"]], ["unlink", "s11", "s30"]], binder("s12", "s30")],
  },
  p4: {
    // No filter on turn 1: a Matter is turned away at the Forge.
    win: [[["build", "s10", "splitter"], ["link", "s00", "s10"], ["link", "s10", "s30"]], [["link", "s10", "s33"]], [], [["link", "s00", "s03"]]],
    best: [
      [["build", "s10", "splitter"], ["link", "s00", "s10"], ["link", "s10", "s30"], ["filter", "s10", "s30", "charge"]],
      [["link", "s10", "s33"], ["filter", "s10", "s33", "matter"]],
      [],
      [["link", "s00", "s03"]],
    ],
  },
  a1: {
    // The Loom's old link to the Clinic left in place: Signals turned away.
    win: [binder("s11", "s20"), tuner("s12", "s11", "s30"), [["fold", ["s11", "s12"]]], [["install", "s22", "i1"], ["link", "s01", "s22"], ["link", "s02", "s22"], ["link", "s22", "s33"]], binder("s21", "s20")],
    best: [binder("s11", "s20"), tuner("s12", "s11", "s30"), [["fold", ["s11", "s12"]], ["unlink", "s11", "s20"]], [["install", "s22", "i1"], ["link", "s01", "s22"], ["link", "s02", "s22"], ["link", "s22", "s33"]], binder("s21", "s20")],
  },
  a2: {
    // Taken out and linked again the right way, and sent first: three changes.
    win: [[["unlink", "s22", "s11"], ["link", "s11", "s22"], ["first", "s11", "s22"]], [], [], []],
    // It was only the wrong way round.
    best: [[["reverse", "s22", "s11"]], [], [], []],
  },
  a3: {
    // Never a Signal for the Wireman: the Market is missed on turn 4.
    win: [[["build", "s11", "binder"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s30"], ["link", "s01", "s20"]], [], [], [], []],
    best: [
      [["build", "s11", "binder"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s30"], ["link", "s01", "s20"]],
      tuner("s22", "s11", "s33"),
      [["deepen", "spark"], ["build", "s10", "relay"], ["link", "s01", "s10"], ["link", "s10", "s20"]],
      [],
      [],
    ],
  },
  a4a: {
    // A Relay from the Quarry, and the Spring sent to the Stall first: short of Charge.
    win: [
      [["build", "s13", "relay"], ["link", "s03", "s13"], ["link", "s13", "s30"], ["build", "s10", "splitter"], ["link", "s00", "s10"], ["link", "s10", "s33"], ["filter", "s10", "s33", "charge"], ["link", "s10", "s30"], ["filter", "s10", "s30", "matter"]],
      [], [], [["link", "s00", "s31"], ["first", "s00", "s31"]], [],
    ],
    best: [
      [["link", "s03", "s30"], ["build", "s10", "splitter"], ["link", "s00", "s10"], ["link", "s10", "s33"], ["filter", "s10", "s33", "charge"], ["link", "s10", "s30"], ["filter", "s10", "s30", "matter"]],
      [], [], [["link", "s00", "s31"]], [],
    ],
  },
  a4b: {
    // One Binder splits between the Ovens and the Reservoir: short on turn 4.
    win: [binder("s11", "s31"), [["build", "s21", "reservoir"], ["link", "s11", "s21"]], [["link", "s21", "s31"], ["build", "s12", "binder"], ["link", "s01", "s12"], ["link", "s02", "s12"], ["link", "s12", "s21"]], [["unlink", "s21", "s31"]], [["link", "s21", "s31"]]],
    best: [binder("s11", "s31"), [["build", "s21", "reservoir"], ["link", "s11", "s21"]], [["link", "s21", "s31"], ["unlink", "s11", "s21"], ["build", "s12", "binder"], ["link", "s01", "s12"], ["link", "s02", "s12"], ["link", "s12", "s21"]], [["unlink", "s21", "s31"]], [["link", "s21", "s31"]]],
  },
  a5: {
    // Pike's own: he builds his second Binder before he folds.
    win: [binder("s11", "s30"), tuner("s22", "s11", "s33"), binder("s12", "s30"), [["fold", ["s11", "s22"]], ["unlink", "s11", "s30"]], []],
    best: [binder("s11", "s30"), tuner("s22", "s11", "s33"), [["fold", ["s11", "s22"]], ["unlink", "s11", "s30"]], binder("s12", "s30"), []],
  },
  a6: {
    // A Relay for the late stroke.
    win: [
      [["link", "s01", "s30"], ["build", "s20", "relay"], ["link", "s01", "s20"], ["link", "s20", "s30"], ["wait", "s20", "s30", 3]],
      [["build", "s11", "binder"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s33"], ["wait", "s11", "s33", 3]],
      [["wait", "s20", "s30", 1]],
      [["wait", "s20", "s30", 3], ["wait", "s11", "s33", 1]],
      [["wait", "s11", "s33", 3]],
    ],
    // A Reservoir does what the Relay did.
    best: [
      [["link", "s01", "s30"], ["build", "s20", "reservoir"], ["link", "s01", "s20"], ["link", "s20", "s30"], ["wait", "s20", "s30", 3]],
      [["build", "s11", "binder"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s33"], ["wait", "s11", "s33", 3]],
      [["wait", "s20", "s30", 1]],
      [["wait", "s20", "s30", 3], ["wait", "s11", "s33", 1]],
      [["wait", "s11", "s33", 3]],
    ],
  },
  a7: {
    // No Tuner on the Spring: two Signals, not three, at the end.
    win: [binder("s11", "s30"), [...tuner("s22", "s11", "s33"), ["link", "s01", "s03"]], [["fold", ["s11", "s22"]], ["unlink", "s11", "s30"]], [["link", "s20", "s30"]], [], []],
    best: [binder("s11", "s30"), [...tuner("s22", "s11", "s33"), ["link", "s01", "s03"]], [["fold", ["s11", "s22"]], ["unlink", "s11", "s30"]], [["link", "s20", "s30"]], [], [["build", "s21", "tuner"], ["link", "s20", "s21"], ["link", "s21", "s33"]]],
  },
  a8: {
    // Taken out and linked again, to wait: three changes.
    win: [[["unlink", "s01", "s12"], ["link", "s01", "s12"], ["wait", "s01", "s12", 2]], [], [], []],
    best: [[["wait", "s01", "s12", 2]], [], [], []],
  },
  a9: {
    // The Binder moved twice, and the Tuner a turn late.
    win: [[], [["build", "s11", "catalyst"], ["link", "s20", "s11"], ["first", "s20", "s11"]], [["unlink", "s20", "s11"], ["move", "s13", "s23"], ["move", "s23", "s12"]], [["move", "s20", "s21"]], []],
    best: [[], [["build", "s11", "catalyst"], ["link", "s20", "s11"], ["first", "s20", "s11"]], [["unlink", "s20", "s11"], ["move", "s13", "s12"], ["move", "s20", "s21"]], [], []],
  },
  ag: {
    // No Spring for the Clinic when the Instant link takes the Binder's Cells.
    win: [
      binder("s11", "s30"), tuner("s22", "s11", "s33"), [["fold", ["s11", "s22"]], ["unlink", "s11", "s30"]], binder("s12", "s30"),
      [["link", "s01", "s03"], ...tuner("s23", "s12", "s33")],
      [["upgrade", "s12", "s23", "instant"]],
      [["fold", ["s12", "s23"]], ["unlink", "s12", "s30"], ["link", "s20", "s30"]],
      [],
    ],
    best: [
      binder("s11", "s30"), tuner("s22", "s11", "s33"), [["fold", ["s11", "s22"]], ["unlink", "s11", "s30"]], binder("s12", "s30"),
      [["link", "s01", "s03"], ...tuner("s23", "s12", "s33")],
      [["upgrade", "s12", "s23", "instant"], ["link", "s20", "s30"]],
      [["fold", ["s12", "s23"]], ["unlink", "s12", "s30"]],
      [],
    ],
  },
};
