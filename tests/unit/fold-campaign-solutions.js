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
  // Act II, the Steamworks (1.21.0).
  b1: {
    // Leaving the Engine House last in the Boiler's link order: Steam goes elsewhere first and goals are missed.
    win: [
      [["link", "s01", "s32"]],
      [["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s30"], ["link", "s01", "s03"]],
      [["link", "s01", "s33"]], [], [], [],
    ],
    best: [
      [["link", "s01", "s32"]],
      [["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s30"], ["link", "s01", "s03"]],
      [["link", "s01", "s33"], ["first", "s01", "s33"]], [], [], [["first", "s01", "s32"]],
    ],
  },
  b2: {
    // Venting through the Binder until a spare Splitter takes it over, a turn late: Pressure reaches 3.
    win: [
      [["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s03", "s11"], ["link", "s11", "s31"], ["link", "s02", "s20"], ["link", "s02", "s11"]],
      [],
      [["build", "s22", "tuner"], ["unlink", "s02", "s11"], ["link", "s11", "s22"], ["first", "s11", "s22"], ["link", "s22", "s33"], ["link", "s02", "s22"]],
      [], [["build", "s21", "splitter"], ["link", "s02", "s21"]], [],
    ],
    best: [
      [["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s03", "s11"], ["link", "s11", "s31"], ["link", "s02", "s20"], ["link", "s02", "s11"]],
      [],
      [["build", "s22", "tuner"], ["unlink", "s02", "s11"], ["link", "s11", "s22"], ["first", "s11", "s22"], ["link", "s22", "s33"], ["link", "s02", "s22"]],
      [["build", "s21", "splitter"], ["link", "s02", "s21"]], [], [],
    ],
  },
  b3: {
    // A second Reinforced link, to feed the Press faster: the first star goes.
    win: [
      [["build", "s12", "press"], ["link", "s02", "s12"], ["link", "s01", "s12"], ["link", "s12", "s32"], ["upgrade", "s12", "s32", "reinforced"]],
      [["link", "s01", "s30"], ["upgrade", "s02", "s12", "reinforced"]], [["link", "s03", "s12"]], [], [], [],
    ],
    best: [
      [["build", "s12", "press"], ["link", "s02", "s12"], ["link", "s01", "s12"], ["link", "s12", "s32"], ["upgrade", "s12", "s32", "reinforced"]],
      [["link", "s01", "s30"]], [["link", "s03", "s12"]], [], [], [],
    ],
  },
  b4: {
    // Reordering the Boiler's links costs a third change.
    win: [[["link", "s01", "s30"], ["upgrade", "s12", "s33", "reinforced"]], [["first", "s01", "s30"]], [], []],
    best: [[["link", "s01", "s30"], ["upgrade", "s12", "s33", "reinforced"]], [], [], []],
  },
  b5a: {
    // One Press: two bars a turn, and the book fills on turn 5, not 4.
    win: [
      [["build", "s12", "press"], ["link", "s02", "s12"], ["link", "s01", "s12"], ["link", "s12", "s33"], ["upgrade", "s12", "s33", "reinforced"]],
      [["link", "s03", "s12"], ["link", "s01", "s31"]], [], [], [], [],
    ],
    best: [
      [["build", "s12", "press"], ["link", "s02", "s12"], ["link", "s01", "s12"], ["link", "s12", "s33"], ["upgrade", "s12", "s33", "reinforced"]],
      [["link", "s03", "s12"], ["link", "s01", "s31"], ["build", "s13", "press"], ["link", "s02", "s13"], ["link", "s03", "s13"], ["link", "s01", "s13"], ["link", "s13", "s30"]],
      [["upgrade", "s13", "s30", "reinforced"]], [], [], [],
    ],
  },
  b5b: {
    // No Instant link on turn 2: its early Signal is missed. The best makes the
    // Binder's link to the Tuner Instant, and the fold takes it away again.
    win: [
      [["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s03", "s11"], ["link", "s01", "s20"]],
      [["build", "s22", "tuner"], ["link", "s11", "s22"], ["link", "s22", "s33"]],
      [["fold", ["s11", "s22"]]], [["upgrade", "s11", "s33", "instant"]], [], [],
    ],
    best: [
      [["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s03", "s11"], ["link", "s01", "s20"]],
      [["build", "s22", "tuner"], ["link", "s11", "s22"], ["link", "s22", "s33"], ["upgrade", "s11", "s22", "instant"]],
      [["fold", ["s11", "s22"]]], [["upgrade", "s11", "s33", "instant"]], [], [],
    ],
  },
  b6: {
    // Magda's own shift, the one MAGDA counts: the Engine House link Reinforced only on turn 5.
    win: [
      [["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s31"], ["link", "s01", "s30"]],
      [["build", "s12", "press"], ["link", "s03", "s12"], ["link", "s01", "s12"], ["link", "s12", "s33"], ["upgrade", "s12", "s33", "reinforced"]],
      [["link", "s02", "s12"]], [], [["upgrade", "s01", "s30", "reinforced"]], [],
    ],
    // Hold the Press's Steam to beat 2 on its first turn, a second Binder, and every source link that feeds the Press Reinforced.
    best: [
      [["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s31"], ["link", "s01", "s30"]],
      [["build", "s12", "press"], ["link", "s03", "s12"], ["link", "s01", "s12"], ["link", "s12", "s33"], ["upgrade", "s12", "s33", "reinforced"], ["wait", "s01", "s12", 2]],
      [["build", "s21", "binder"], ["link", "s00", "s21"], ["link", "s02", "s21"], ["link", "s21", "s31"], ["upgrade", "s03", "s12", "reinforced"], ["wait", "s01", "s12", 1]],
      [["upgrade", "s01", "s30", "reinforced"], ["link", "s02", "s12"]], [], [],
    ],
  },
  b7: {
    // No fold: the Beacon's Signals come a beat too late.
    win: [
      [["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s03", "s11"], ["link", "s11", "s30"], ["link", "s01", "s31"]],
      [["build", "s22", "tuner"], ["link", "s11", "s22"], ["first", "s11", "s22"], ["link", "s22", "s33"]],
      [["build", "s12", "binder"], ["link", "s00", "s12"], ["link", "s03", "s12"], ["link", "s12", "s30"], ["unlink", "s11", "s30"], ["link", "s01", "s32"]],
      [], [], [],
    ],
    best: [
      [["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s03", "s11"], ["link", "s11", "s30"], ["link", "s01", "s31"]],
      [["build", "s22", "tuner"], ["link", "s11", "s22"], ["first", "s11", "s22"], ["link", "s22", "s33"]],
      [["build", "s12", "binder"], ["link", "s00", "s12"], ["link", "s03", "s12"], ["link", "s12", "s30"], ["unlink", "s11", "s30"], ["link", "s01", "s32"]],
      [["fold", ["s11", "s22"]]], [], [],
    ],
  },
  b8: {
    // One Press: the quota fills, but the kitchen goes short when the quarrymen walk.
    win: [
      [["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s30"], ["link", "s01", "s31"]],
      [["build", "s12", "press"], ["link", "s03", "s12"], ["link", "s01", "s12"], ["link", "s12", "s33"], ["upgrade", "s12", "s33", "reinforced"]],
      [["link", "s02", "s12"]], [], [], [], [],
    ],
    // A second Press built while the Boiler is cold, and the links moved as the strike moves.
    best: [
      [["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s30"], ["link", "s01", "s31"]],
      [["build", "s12", "press"], ["link", "s03", "s12"], ["link", "s01", "s12"], ["first", "s01", "s12"], ["link", "s12", "s33"], ["upgrade", "s12", "s33", "reinforced"], ["link", "s02", "s12"]],
      [["build", "s13", "press"], ["link", "s03", "s13"], ["link", "s01", "s13"], ["link", "s13", "s33"], ["first", "s01", "s13"]],
      [["upgrade", "s13", "s33", "reinforced"], ["link", "s02", "s13"]],
      [["link", "s03", "s11"], ["first", "s03", "s11"]],
      [["unlink", "s03", "s11"]],
      [["unlink", "s02", "s13"], ["first", "s01", "s31"]],
    ],
  },
  b9: {
    // One Binder, no Circuit, and the finale's low notes from one Boiler: a rhythm missed.
    win: [
      [["build", "s12", "binder"], ["link", "s00", "s12"], ["link", "s02", "s12"], ["link", "s12", "s31"], ["link", "s01", "s30"]],
      [["link", "s03", "s33"], ["wait", "s03", "s33", 3]],
      [["link", "s03", "s30"], ["wait", "s03", "s30", 3], ["first", "s03", "s30"]],
      [["unlink", "s03", "s30"], ["wait", "s03", "s33", 2]],
      [["wait", "s01", "s30", 2], ["link", "s01", "s33"], ["first", "s01", "s30"], ["wait", "s03", "s33", 3]],
      [["unlink", "s01", "s33"], ["wait", "s03", "s33", 1], ["link", "s03", "s30"], ["wait", "s03", "s30", 3]],
    ],
    best: [
      [["build", "s12", "binder"], ["link", "s00", "s12"], ["link", "s02", "s12"], ["link", "s12", "s31"], ["link", "s01", "s30"]],
      [["link", "s03", "s33"], ["wait", "s03", "s33", 3]],
      [["link", "s03", "s30"], ["wait", "s03", "s30", 3], ["first", "s03", "s30"]],
      [["unlink", "s03", "s30"], ["wait", "s03", "s33", 2], ["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"]],
      [["wait", "s01", "s30", 2], ["link", "s01", "s33"], ["first", "s01", "s30"], ["wait", "s03", "s33", 3], ["build", "s22", "tuner"], ["link", "s11", "s22"]],
      [["unlink", "s01", "s33"], ["wait", "s01", "s30", 1], ["wait", "s03", "s33", 1], ["link", "s03", "s30"], ["wait", "s03", "s30", 3], ["build", "s21", "splitter"], ["link", "s22", "s21"], ["link", "s21", "s11"]],
    ],
  },
  bg: {
    // No fold, and the second Fault takes out the Beacon's Binder.
    win: [
      [["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s31"], ["link", "s01", "s30"]],
      [["build", "s12", "press"], ["link", "s03", "s12"], ["link", "s01", "s12"], ["first", "s01", "s12"], ["wait", "s01", "s12", 2], ["link", "s12", "s32"], ["upgrade", "s12", "s32", "reinforced"]],
      [["link", "s02", "s12"], ["upgrade", "s01", "s30", "reinforced"]],
      [["wait", "s01", "s12", 1], ["upgrade", "s03", "s12", "reinforced"]],
      [["build", "s21", "binder"], ["link", "s00", "s21"], ["link", "s02", "s21"], ["link", "s21", "s31"]],
      [["build", "s22", "tuner"], ["link", "s11", "s22"], ["link", "s22", "s33"], ["first", "s11", "s22"], ["unlink", "s11", "s31"], ["upgrade", "s01", "s12", "reinforced"]],
      [], [], [], [],
    ],
    // Fold the Binder and Tuner across an Instant link for the Clockwork of Time, then move it out of the second Fault's way.
    best: [
      [["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s31"], ["link", "s01", "s30"]],
      [["build", "s12", "press"], ["link", "s03", "s12"], ["link", "s01", "s12"], ["first", "s01", "s12"], ["wait", "s01", "s12", 2], ["link", "s12", "s32"], ["upgrade", "s12", "s32", "reinforced"]],
      [["link", "s02", "s12"], ["upgrade", "s01", "s30", "reinforced"]],
      [["wait", "s01", "s12", 1], ["upgrade", "s03", "s12", "reinforced"]],
      [["build", "s21", "binder"], ["link", "s00", "s21"], ["link", "s02", "s21"], ["link", "s21", "s31"]],
      [["build", "s22", "tuner"], ["link", "s11", "s22"], ["link", "s22", "s33"], ["first", "s11", "s22"], ["unlink", "s11", "s31"], ["upgrade", "s01", "s12", "reinforced"]],
      [["upgrade", "s11", "s22", "instant"]],
      [["fold", ["s11", "s22"]]],
      [["move", "s11", "s13"]],
      [],
    ],
  },
  c1: {
    // The Binder straight to the Clinic on turn 3: a plain Cell costs the third star.
    win: [[["build", "s20", "lens"], ["link", "s01", "s20"], ["link", "s20", "s30"]], [], [["build", "s12", "binder"], ["link", "s01", "s12"], ["link", "s03", "s12"], ["link", "s12", "s34"]], [["build", "s23", "lens"], ["unlink", "s12", "s34"], ["link", "s12", "s23"], ["link", "s23", "s34"]], [], []],
    best: [[["build", "s20", "lens"], ["link", "s01", "s20"], ["link", "s20", "s30"]], [["build", "s12", "binder"], ["link", "s01", "s12"], ["link", "s03", "s12"]], [["build", "s23", "lens"], ["link", "s12", "s23"], ["link", "s23", "s34"]], [], [], []],
  },
  c2: {
    // One Reservoir shared by both Lamps: the second night goes short.
    win: [[["build", "s12", "binder"], ["link", "s01", "s12"], ["link", "s03", "s12"], ["link", "s12", "s32"]], [["build", "s20", "reservoir"], ["link", "s01", "s20"], ["link", "s20", "s30"], ["link", "s20", "s34"]], [], [["build", "s24", "reservoir"], ["link", "s01", "s24"], ["link", "s24", "s34"]], [], [], []],
    // The Binder's link waits a beat so the Skylight fills the Reservoirs; each Lamp gets its own.
    best: [[["build", "s12", "binder"], ["link", "s01", "s12"], ["link", "s03", "s12"], ["link", "s12", "s32"]], [["build", "s20", "reservoir"], ["link", "s01", "s20"], ["link", "s20", "s30"], ["link", "s20", "s34"], ["wait", "s01", "s12", 2]], [["build", "s24", "reservoir"], ["link", "s01", "s24"], ["link", "s24", "s34"]], [["unlink", "s20", "s34"]], [], [["wait", "s01", "s12", 1]], []],
  },
  c3: {
    // Oiling the Tuner on the last turn as well: three Oils.
    win: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s04", "s11"], ["link", "s11", "s30"]], [["link", "s02", "s11"]], [["build", "s22", "tuner"], ["unlink", "s02", "s11"], ["link", "s11", "s22"], ["first", "s11", "s22"], ["link", "s22", "s34"]], [["build", "s12", "binder"], ["link", "s00", "s12"], ["link", "s04", "s12"], ["link", "s12", "s22"], ["first", "s12", "s22"], ["link", "s12", "s30"], ["unlink", "s00", "s11"], ["unlink", "s04", "s11"], ["link", "s02", "s11"]], [["unlink", "s02", "s11"], ["link", "s00", "s11"], ["link", "s04", "s11"], ["unlink", "s12", "s22"]], [["unlink", "s00", "s12"], ["unlink", "s04", "s12"], ["link", "s02", "s22"]]],
    // A second Binder takes the work while the first is oiled, idle; then each rests in turn.
    best: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s04", "s11"], ["link", "s11", "s30"]], [["link", "s02", "s11"]], [["build", "s22", "tuner"], ["unlink", "s02", "s11"], ["link", "s11", "s22"], ["first", "s11", "s22"], ["link", "s22", "s34"]], [["build", "s12", "binder"], ["link", "s00", "s12"], ["link", "s04", "s12"], ["link", "s12", "s22"], ["first", "s12", "s22"], ["link", "s12", "s30"], ["unlink", "s00", "s11"], ["unlink", "s04", "s11"], ["link", "s02", "s11"]], [["unlink", "s02", "s11"], ["link", "s00", "s11"], ["link", "s04", "s11"], ["unlink", "s12", "s22"]], [["unlink", "s00", "s12"], ["unlink", "s04", "s12"]]],
  },
  c4: {
    // Through the riveted Relay: one Signal a turn, and the optional goals missed.
    win: [[["link", "s02", "s11"], ["link", "s12", "s23"]], [["fold", ["s11", "s12"]]], [], [], []],
    // Straight to the Orrery, then fold the Instant pair: the Clockwork of Time.
    best: [[["link", "s02", "s11"], ["link", "s12", "s34"]], [["fold", ["s11", "s12"]]], [], [], []],
  },
  c5a: {
    // Every window served plain, and no Triad: one star.
    win: [[["link", "s02", "s30"]], [["build", "s12", "tuner"], ["link", "s02", "s12"], ["link", "s12", "s32"]], [["build", "s13", "splitter"], ["link", "s02", "s13"], ["link", "s13", "s34"], ["filter", "s13", "s34", "charge"]], [], [], []],
    // One Lens Grinder hops from window to window; then the Tuner gets two Cells a beat, the Separator works the spare, and the three fold into a Thinking Ecosystem.
    best: [[["build", "s21", "lens"], ["link", "s02", "s21"], ["link", "s21", "s30"]], [["build", "s12", "tuner"], ["link", "s02", "s12"], ["unlink", "s02", "s21"], ["unlink", "s21", "s30"], ["link", "s02", "s30"], ["link", "s12", "s21"], ["link", "s21", "s32"]], [["build", "s13", "splitter"], ["link", "s02", "s13"], ["link", "s13", "s21"], ["unlink", "s12", "s21"], ["unlink", "s21", "s32"], ["link", "s12", "s32"], ["link", "s21", "s34"], ["filter", "s21", "s34", "charge"]], [["build", "s22", "binder"], ["link", "s13", "s22"], ["link", "s22", "s12"], ["link", "s12", "s13"], ["filter", "s12", "s13", "cell"], ["upgrade", "s13", "s22", "reinforced"], ["first", "s13", "s22"]], [["unlink", "s02", "s13"], ["upgrade", "s02", "s12", "reinforced"]], [["fold",  ["s12", "s13", "s22"]]]],
  },
  c5b: {
    // The Spark still feeds the Binder on the last night: the South Post has one route, and a short night costs Stability.
    win: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s32"]], [["link", "s00", "s30"]], [["build", "s24", "reservoir"], ["link", "s04", "s24"], ["link", "s24", "s30"], ["link", "s24", "s34"]], [["link", "s00", "s34"]], [], []],
    // Both Posts reached by the Spark and by the Reservoir: two short nights, both shielded.
    best: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s32"]], [["link", "s00", "s30"]], [["build", "s24", "reservoir"], ["link", "s04", "s24"], ["link", "s24", "s30"], ["link", "s24", "s34"]], [["link", "s00", "s34"]], [], [["unlink", "s00", "s11"]]],
  },
  c6: {
    // Cassius Vane's own replay (a test checks it): two folds deep.
    win: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s33"]], [["build", "s12", "tuner"], ["link", "s11", "s12"], ["first", "s11", "s12"], ["link", "s12", "s31"]], [["fold", ["s11", "s12"]], ["unlink", "s11", "s33"], ["link", "s04", "s33"]], [["build", "s13", "splitter"], ["link", "s04", "s13"], ["link", "s13", "s11"]], [["fold", ["s13", "s11"]]], [["build", "s23", "binder"], ["unlink", "s00", "s13"], ["unlink", "s02", "s13"], ["link", "s00", "s23"], ["link", "s02", "s23"], ["link", "s23", "s13"]], [], []],
    // One room more: the Binder that feeds his invention folds in too, three deep.
    best: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s33"]], [["build", "s12", "tuner"], ["link", "s11", "s12"], ["first", "s11", "s12"], ["link", "s12", "s31"]], [["fold", ["s11", "s12"]], ["unlink", "s11", "s33"], ["link", "s04", "s33"]], [["build", "s13", "splitter"], ["link", "s04", "s13"], ["link", "s13", "s11"]], [["fold", ["s13", "s11"]]], [["build", "s23", "binder"], ["unlink", "s00", "s13"], ["unlink", "s02", "s13"], ["link", "s00", "s23"], ["link", "s02", "s23"], ["link", "s23", "s13"]], [["fold", ["s23", "s13"]]], []],
  },
  c7: {
    // No Oil for the second Binder: it seizes on turn 6, and the Clinic goes short.
    win: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s04", "s11"], ["link", "s11", "s30"]], [["build", "s12", "tuner"], ["link", "s11", "s12"], ["first", "s11", "s12"], ["link", "s12", "s34"]], [["fold", ["s11", "s12"]], ["unlink", "s11", "s30"]], [["build", "s21", "binder"], ["link", "s00", "s21"], ["link", "s04", "s21"], ["link", "s21", "s30"]], [], [], []],
    // Fold the worn Binder and Tuner into a new invention, with no Wear and twice the life; Oil only the Binder that takes over.
    best: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s04", "s11"], ["link", "s11", "s30"]], [["build", "s12", "tuner"], ["link", "s11", "s12"], ["first", "s11", "s12"], ["link", "s12", "s34"]], [["fold", ["s11", "s12"]], ["unlink", "s11", "s30"]], [["build", "s21", "binder"], ["link", "s00", "s21"], ["link", "s04", "s21"], ["link", "s21", "s30"]], [], [["link", "s02", "s21"]], []],
  },
  c8: {
    // The Bridge taken down on the last turn: the Telescope goes short, and there is no Bridge at the end.
    win: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s01", "s11"], ["link", "s11", "s30"]], [["build", "s13", "tuner"], ["link", "s04", "s13"], ["link", "s13", "s34"], ["link", "s04", "s34"], ["filter", "s04", "s34", "signal"]], [["link", "s11", "s13"], ["first", "s11", "s13"]], [], [], [["unlink", "s11", "s13"]]],
    // The Kiln linked to the Telescope makes the east a network of its own; the Tuner fed by both sides is a Bridge, and works twice a beat.
    best: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s01", "s11"], ["link", "s11", "s30"]], [["build", "s13", "tuner"], ["link", "s04", "s13"], ["link", "s13", "s34"], ["link", "s04", "s34"], ["filter", "s04", "s34", "signal"]], [["link", "s11", "s13"], ["first", "s11", "s13"]], [], [], []],
  },
  c9: {
    // One fold, ground Fine: it does the work, but goes no deeper.
    win: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s30"]], [["build", "s12", "tuner"], ["link", "s11", "s12"], ["first", "s11", "s12"], ["link", "s12", "s33"]], [["fold", ["s11", "s12"]], ["unlink", "s11", "s30"], ["link", "s04", "s30"]], [["build", "s22", "lens"], ["unlink", "s11", "s33"], ["link", "s11", "s22"], ["link", "s22", "s33"]], [], [], [], []],
    // Fold the Binder and Tuner, then a Separator that feeds the invention all it works on, then a Binder that feeds that: three deep.
    best: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s30"]], [["build", "s12", "tuner"], ["link", "s11", "s12"], ["first", "s11", "s12"], ["link", "s12", "s33"]], [["fold", ["s11", "s12"]], ["unlink", "s11", "s30"], ["link", "s04", "s30"]], [["build", "s22", "lens"], ["unlink", "s11", "s33"], ["link", "s11", "s22"], ["link", "s22", "s33"]], [["build", "s13", "splitter"], ["link", "s04", "s13"], ["link", "s13", "s11"], ["unlink", "s00", "s11"], ["unlink", "s02", "s11"]], [["fold", ["s13", "s11"]]], [["build", "s23", "binder"], ["link", "s00", "s23"], ["link", "s02", "s23"], ["link", "s23", "s13"]], [["fold", ["s23", "s13"]]]],
  },
  cg: {
    // Every night lit, but the Synchronizer's loop is never folded: no Living Core.
    win: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s30"]], [["build", "s12", "tuner"], ["link", "s11", "s12"], ["first", "s11", "s12"], ["link", "s12", "s34"]], [["build", "s21", "binder"], ["link", "s00", "s21"], ["link", "s02", "s21"], ["link", "s21", "s30"]], [["fold", ["s11", "s12"]], ["unlink", "s11", "s30"]], [["build", "s24", "lens"], ["unlink", "s11", "s34"], ["link", "s11", "s24"], ["link", "s24", "s34"]], [["build", "s13", "catalyst"], ["link", "s11", "s13"], ["link", "s04", "s21"]], [["build", "s22", "binder"], ["link", "s00", "s22"], ["link", "s02", "s22"]], [["build", "s32", "tuner"], ["link", "s22", "s32"], ["first", "s22", "s32"], ["unlink", "s00", "s11"], ["unlink", "s02", "s11"], ["first", "s02", "s21"]], [["build", "s23", "synchronizer"], ["link", "s22", "s23"], ["link", "s32", "s23"], ["build", "s33", "relay"], ["link", "s23", "s33"], ["link", "s33", "s32"], ["upgrade", "s24", "s34", "insulated"], ["link", "s00", "s11"], ["link", "s02", "s11"]], [["unlink", "s00", "s11"], ["unlink", "s02", "s11"]], [["link", "s00", "s11"], ["link", "s02", "s11"]], []],
    // A folded Signal Loom ground Fine for the Lamp, an Insulated link through the storms, and a Tuner and Synchronizer folded in a Circuit beside the primed Catalyst: a Living Core.
    best: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s30"]], [["build", "s12", "tuner"], ["link", "s11", "s12"], ["first", "s11", "s12"], ["link", "s12", "s34"]], [["build", "s21", "binder"], ["link", "s00", "s21"], ["link", "s02", "s21"], ["link", "s21", "s30"]], [["fold", ["s11", "s12"]], ["unlink", "s11", "s30"]], [["build", "s24", "lens"], ["unlink", "s11", "s34"], ["link", "s11", "s24"], ["link", "s24", "s34"]], [["build", "s13", "catalyst"], ["link", "s11", "s13"], ["link", "s04", "s21"]], [["build", "s22", "binder"], ["link", "s00", "s22"], ["link", "s02", "s22"]], [["build", "s32", "tuner"], ["link", "s22", "s32"], ["first", "s22", "s32"], ["unlink", "s00", "s11"], ["unlink", "s02", "s11"], ["first", "s02", "s21"]], [["build", "s23", "synchronizer"], ["link", "s22", "s23"], ["link", "s32", "s23"], ["build", "s33", "relay"], ["link", "s23", "s33"], ["link", "s33", "s32"], ["upgrade", "s24", "s34", "insulated"], ["link", "s00", "s11"], ["link", "s02", "s11"]], [["unlink", "s00", "s11"], ["unlink", "s02", "s11"]], [["fold", ["s32", "s23"]], ["link", "s00", "s11"], ["link", "s02", "s11"]], []],
  },
  // Act IV, the Undercroft (1.23.0).
  d1: {
    // Two Relays feel through the dark to the Coal Seam, and the Binder beside it: one corner never found.
    win: [[["link", "s00", "s30"], ["build", "s10", "relay"], ["build", "s11", "relay"]], [], [["build", "s12", "binder"], ["link", "s00", "s12"], ["link", "s13", "s12"], ["link", "s12", "s34"]], [], [], [], [], []],
    // A Lantern on turn 1 lights the Coal Seam; the Binder's links find the rest of the board.
    best: [[["link", "s00", "s30"], ["build", "s10", "relay"], ["build", "s11", "lantern"]], [], [["build", "s23", "binder"], ["link", "s00", "s23"], ["link", "s13", "s23"], ["link", "s23", "s34"]], [], [], [], [], []],
  },
  d2: {
    // The Gallery Lamp's link is chewed once, and the Pump House's last pair falls short.
    win: [[["build", "s14", "binder"], ["link", "s00", "s14"], ["link", "s04", "s14"], ["link", "s14", "s34"], ["link", "s00", "s30"]], [], [], [], [["unlink", "s00", "s14"], ["build", "s02", "relay"], ["link", "s00", "s02"], ["link", "s02", "s14"]], [["unlink", "s00", "s02"], ["unlink", "s02", "s14"], ["build", "s13", "relay"], ["link", "s00", "s13"], ["link", "s13", "s14"]], [], []],
    // Relays where the Mites walk: a link that only ends on a walk is never chewed.
    best: [[["build", "s14", "binder"], ["link", "s00", "s14"], ["link", "s04", "s14"], ["link", "s14", "s34"], ["link", "s00", "s30"]], [], [], [["unlink", "s00", "s30"], ["build", "s20", "relay"], ["link", "s00", "s20"], ["link", "s20", "s30"]], [["unlink", "s00", "s14"], ["build", "s02", "relay"], ["link", "s00", "s02"], ["link", "s02", "s14"]], [["unlink", "s00", "s02"], ["unlink", "s02", "s14"], ["build", "s13", "relay"], ["link", "s00", "s13"], ["link", "s13", "s14"]], [], [["unlink", "s00", "s13"], ["unlink", "s13", "s14"], ["link", "s00", "s14"]]],
  },
  d3: {
    // A second Sentry by the far wall: safe, but one Sentry too many.
    win: [[["build", "s21", "sentry"], ["link", "s04", "s34"]], [["build", "s12", "tuner"], ["link", "s04", "s12"], ["link", "s12", "s31"]], [["build", "s01", "binder"], ["link", "s00", "s01"], ["link", "s02", "s01"], ["link", "s01", "s12"], ["unlink", "s04", "s12"]], [], [["build", "s14", "sentry"]], [], []],
    // One Sentry where the walks begin, and a Relay where the last one crosses.
    best: [[["build", "s21", "sentry"], ["link", "s04", "s34"]], [["build", "s12", "tuner"], ["link", "s04", "s12"], ["link", "s12", "s31"]], [["build", "s01", "binder"], ["link", "s00", "s01"], ["link", "s02", "s01"], ["link", "s01", "s12"], ["unlink", "s04", "s12"]], [], [], [["unlink", "s04", "s34"], ["build", "s14", "relay"], ["link", "s04", "s14"], ["link", "s14", "s34"]], []],
  },
  d4: {
    // The Upper Works wait a turn for their Tuner, and nothing goes back up the Up Shaft.
    win: [[["build", "u22", "binder"], ["link", "s00", "s21"], ["link", "u21", "u22"], ["link", "u03", "u22"], ["link", "u22", "u30"]], [], [["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s04", "s11"], ["link", "s11", "s33"]], [["build", "s12", "tuner"], ["unlink", "s11", "s33"], ["link", "s11", "s12"], ["link", "s12", "s33"]], [], [], []],
    // Down one Shaft and up the other: a Circuit through both decks.
    best: [[["build", "u22", "binder"], ["link", "s00", "s21"], ["link", "u21", "u22"], ["link", "u03", "u22"], ["link", "u22", "u30"]], [["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s04", "s11"]], [["build", "s12", "tuner"], ["link", "s11", "s12"], ["link", "s12", "s33"]], [["link", "u22", "u23"], ["link", "s23", "s12"], ["link", "s12", "s21"]], [], [], []],
  },
  d5: {
    // A Lantern finds the Sump: three changes, but the Drain goes without.
    win: [[["link", "s11", "s34"]], [], [["build", "s21", "lantern"], ["link", "s22", "s30"]], [], [], [], []],
    // The link to the Drain finds the Sump beside it: three changes, every goal met.
    best: [[["link", "s11", "s34"]], [["link", "s00", "s20"]], [["link", "s22", "s30"]], [], [], [], []],
  },
  d6a: {
    // The Nest cleared by turn 4, but all the Oil goes to the Binder after: the Tuner seizes on the last turn.
    win: [[["build", "s10", "binder"], ["build", "s20", "relay"], ["link", "s00", "s10"], ["link", "s01", "s10"], ["link", "s10", "s20"], ["link", "s20", "s30"]], [["build", "s14", "tuner"], ["link", "s02", "s22"]], [["link", "s04", "s14"], ["link", "s14", "s34"]], [], [["unlink", "s02", "s22"], ["link", "s02", "s10"]], [["unlink", "s10", "s20"], ["link", "s10", "s30"]], [], []],
    // Three Oil down the Nest, then Oil turn about to the Binder and the Tuner: nothing seizes.
    best: [[["build", "s10", "binder"], ["build", "s20", "relay"], ["link", "s00", "s10"], ["link", "s01", "s10"], ["link", "s10", "s20"], ["link", "s20", "s30"]], [["build", "s14", "tuner"], ["link", "s02", "s22"]], [["link", "s04", "s14"], ["link", "s14", "s34"]], [], [["unlink", "s02", "s22"], ["link", "s02", "s10"]], [["unlink", "s02", "s10"], ["link", "s02", "s14"], ["unlink", "s10", "s20"], ["link", "s10", "s30"]], [["unlink", "s02", "s14"], ["link", "s02", "s10"]], []],
  },
  d6b: {
    // The Relay that finds the Vault Kiln goes down a turn late; the Nexus works all the same.
    win: [[["build", "s10", "relay"], ["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s30"]], [["build", "s21", "tuner"], ["unlink", "s11", "s30"], ["link", "s11", "s21"], ["link", "s21", "s30"]], [], [["build", "s22", "relay"], ["build", "s23", "synchronizer"], ["unlink", "s21", "s30"], ["link", "s21", "s23"], ["link", "s33", "s23"]], [["fold", ["s21", "s23"]], ["link", "s21", "s34"], ["upgrade", "s21", "s34", "insulated"]], [], [], []],
    // The Vault Kiln found on turn 3, and a Synchronizer on the Binder's Signal and the Kiln's Cell: a Nexus from then on, folded and kept.
    best: [[["build", "s10", "relay"], ["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s30"]], [["build", "s21", "tuner"], ["unlink", "s11", "s30"], ["link", "s11", "s21"], ["link", "s21", "s30"]], [["build", "s22", "relay"], ["build", "s23", "synchronizer"], ["unlink", "s21", "s30"], ["link", "s21", "s23"], ["link", "s33", "s23"]], [["fold", ["s21", "s23"]], ["link", "s21", "s34"], ["upgrade", "s21", "s34", "insulated"]], [], [], [], []],
  },
  d7: {
    // Ines's own survey, the one INES counts: two Tuners in a Circuit, and the Clinic and the Survey Lamp each fed two ways.
    win: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s30"], ["link", "s04", "s30"]], [["build", "s12", "tuner"], ["link", "s11", "s12"], ["link", "s12", "s32"]], [["build", "s23", "tuner"], ["link", "s04", "s23"], ["link", "s23", "s32"]], [["link", "s12", "s23"], ["filter", "s12", "s23", "cell"], ["upgrade", "s12", "s23", "twoway"]], [], [], [], []],
    // Five at once: two Circuits, a Nexus on the Synchronizer, and the Clinic and the Depot each Redundant.
    best: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s30"], ["link", "s04", "s30"]], [["build", "s12", "tuner"], ["link", "s11", "s12"], ["link", "s12", "s32"], ["link", "s00", "s34"]], [["build", "s23", "tuner"], ["link", "s04", "s23"], ["link", "s23", "s32"]], [["build", "s13", "synchronizer"], ["unlink", "s12", "s32"], ["link", "s12", "s13"], ["link", "s12", "s32"], ["build", "s14", "relay"], ["build", "s03", "relay"], ["link", "s04", "s14"], ["link", "s14", "s03"], ["link", "s03", "s13"], ["unlink", "s11", "s30"], ["link", "s11", "s30"]], [["build", "s24", "splitter"], ["link", "s04", "s24"], ["link", "s24", "s34"], ["filter", "s24", "s34", "charge"], ["link", "s23", "s24"], ["filter", "s23", "s24", "cell"], ["upgrade", "s23", "s24", "twoway"]], [["filter", "s12", "s13", "signal"], ["upgrade", "s12", "s13", "twoway"]], [], []],
  },
  d8: {
    // One Binder and one link, chewed now and then: the purse is full, but two sites never found.
    win: [[["build", "s01", "relay"], ["build", "s03", "relay"], ["build", "s02", "binder"], ["link", "s00", "s02"], ["link", "s04", "s02"], ["link", "s02", "s32"]], [], [], [], [], [], []],
    // Relays where the walks end, the Lost Cache found on turn 3, and Relays feel out the last corners.
    best: [[["build", "s01", "relay"], ["build", "s03", "relay"], ["build", "s02", "binder"], ["link", "s00", "s02"], ["link", "s04", "s02"], ["link", "s02", "s32"]], [["unlink", "s02", "s32"], ["build", "s12", "relay"], ["link", "s02", "s12"], ["link", "s12", "s32"]], [["unlink", "s02", "s12"], ["unlink", "s12", "s32"], ["build", "s22", "relay"], ["link", "s02", "s22"], ["link", "s22", "s32"], ["link", "s02", "s21"]], [], [], [["build", "s33", "relay"], ["build", "s20", "relay"], ["build", "s14", "relay"], ["unlink", "s02", "s21"], ["link", "s02", "s32"]], []],
  },
  d9: {
    // A Sentry over Vance's Tuner, but the Clinic's link is chewed on the last turn and nothing is folded.
    win: [[["build", "s12", "binder"], ["link", "s00", "s12"], ["link", "s02", "s12"], ["build", "s22", "relay"], ["link", "s04", "s22"], ["link", "s22", "s30"]], [["build", "u22", "sentry"], ["link", "s12", "s13"], ["link", "u13", "u33"]], [["build", "s14", "binder"], ["link", "s00", "s14"], ["link", "s02", "s14"]], [["build", "s24", "tuner"], ["link", "s14", "s24"], ["upgrade", "s14", "s24", "instant"], ["link", "s24", "s34"]], [], [], []],
    // A Relay where the last walk ends, and the Instant-linked Binder and Tuner folded on the last turn: the Clockwork of Time.
    best: [[["build", "s12", "binder"], ["link", "s00", "s12"], ["link", "s02", "s12"], ["build", "s22", "relay"], ["link", "s04", "s22"], ["link", "s22", "s30"]], [["build", "u22", "sentry"], ["link", "s12", "s13"], ["link", "u13", "u33"]], [["build", "s14", "binder"], ["link", "s00", "s14"], ["link", "s02", "s14"]], [["build", "s24", "tuner"], ["link", "s14", "s24"], ["upgrade", "s14", "s24", "instant"], ["link", "s24", "s34"]], [], [], [["unlink", "s22", "s30"], ["build", "s21", "relay"], ["link", "s22", "s21"], ["link", "s21", "s30"], ["fold", ["s14", "s24"]]]],
  },
  dg: {
    // The Clockwork of Time, folded once more, but never three deep: one Wonder.
    win: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s30"]], [["build", "s12", "tuner"], ["unlink", "s11", "s30"], ["link", "s04", "s30"], ["link", "s11", "s12"], ["upgrade", "s11", "s12", "instant"]], [["link", "s12", "s34"]], [["fold", ["s11", "s12"]]], [["build", "s13", "splitter"], ["link", "s04", "s13"], ["link", "s13", "s11"]], [["link", "u02", "u32"], ["build", "u23", "sentry"]], [["fold", ["s13", "s11"]]], [], [], [["build", "s20", "sentry"]], [["build", "u33", "relay"], ["link", "s04", "s21"], ["link", "u21", "u34"]], [], [], []],
    // Time, then folded twice more: a Separator, then a Binder, three folds deep for Dream Architecture; a Sentry on each deck.
    best: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s30"]], [["build", "s12", "tuner"], ["unlink", "s11", "s30"], ["link", "s04", "s30"], ["link", "s11", "s12"], ["upgrade", "s11", "s12", "instant"]], [["link", "s12", "s34"]], [["fold", ["s11", "s12"]]], [["build", "s13", "splitter"], ["link", "s04", "s13"], ["link", "s13", "s11"]], [["link", "u02", "u32"], ["build", "u23", "sentry"]], [["fold", ["s13", "s11"]]], [["build", "s14", "binder"], ["unlink", "s00", "s13"], ["link", "s00", "s14"], ["link", "s02", "s14"], ["link", "s14", "s13"]], [["fold", ["s14", "s13"]]], [["build", "s20", "sentry"]], [["build", "u33", "relay"], ["link", "s04", "s21"], ["link", "u21", "u34"]], [], [], []],
  },
  e1: {
    // No Relays: the beat-4 Signals miss on the chiming turns when the Kiln runs short.
    win: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s40"]], [["build", "s24", "tuner"], ["link", "s04", "s24"], ["link", "s24", "s44"]], [], [], [], [], [], []],
    // A Binder and a Tuner, and Relays on turns 4 and 8 carry the Kiln's Cells to the Bell on the fourth beat.
    best: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s40"]], [["build", "s24", "tuner"], ["link", "s04", "s24"], ["link", "s24", "s44"]], [], [["build", "s34", "relay"], ["unlink", "s24", "s44"], ["link", "s24", "s34"], ["link", "s34", "s44"]], [], [], [], [["build", "s30", "relay"], ["unlink", "s11", "s40"], ["link", "s11", "s30"], ["link", "s30", "s40"]]],
  },
  e2: {
    // A turn rewound: every goal met, with one Moment spent.
    win: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s40"], ["link", "s04", "s44"]], [], [["build", "s31", "tuner"], ["link", "s11", "s31"], ["first", "s11", "s31"], ["link", "s31", "s42"]], [["build", "s12", "binder"], ["link", "s00", "s12"], ["link", "s02", "s12"], ["link", "s12", "s40"], ["unlink", "s11", "s40"]], [["link", "s11", "s40"]], [], [["rewind"], ["build", "s33", "tuner"], ["link", "s12", "s33"], ["first", "s12", "s33"], ["link", "s33", "s42"]], []],
    // Every goal met, and never a Rewind.
    best: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s40"], ["link", "s04", "s44"]], [], [["build", "s31", "tuner"], ["link", "s11", "s31"], ["first", "s11", "s31"], ["link", "s31", "s42"]], [["build", "s12", "binder"], ["link", "s00", "s12"], ["link", "s02", "s12"], ["link", "s12", "s40"], ["unlink", "s11", "s40"]], [["link", "s11", "s40"]], [["build", "s33", "tuner"], ["link", "s12", "s33"], ["first", "s12", "s33"], ["link", "s33", "s42"]], [["first", "s12", "s40"]]],
  },
  e3: {
    // Two Echoes, but no Two-way link: no loop.
    win: [[["build", "s21", "echo"], ["link", "s04", "s21"], ["link", "s21", "s40"]], [["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s40"]], [["build", "s33", "tuner"], ["link", "s21", "s33"], ["link", "s33", "s44"]], [], [["build", "s31", "echo"], ["link", "s21", "s31"], ["link", "s31", "s40"]], [], []],
    // Two Echoes, and a Two-way link between them: an echo loop.
    best: [[["build", "s21", "echo"], ["link", "s04", "s21"], ["link", "s21", "s40"]], [["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s40"]], [["build", "s33", "tuner"], ["link", "s21", "s33"], ["link", "s33", "s44"]], [], [["build", "s31", "echo"], ["link", "s21", "s31"], ["upgrade", "s21", "s31", "twoway"], ["link", "s31", "s40"]], [], []],
  },
  e4: {
    // Her bench mended in three changes.
    win: [[["link", "s23", "s44"], ["link", "s04", "s23"]], [], [], [], [], [["link", "s04", "s40"]]],
    // Her bench mended in two: the Tuner linked to the Bell and fed by the Kiln.
    best: [[["link", "s23", "s44"], ["link", "s04", "s23"]], [], [], [], [], []],
  },
  e5a: {
    // The book full on turn 7.
    win: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s40"]], [["build", "s14", "tuner"], ["link", "s04", "s14"], ["link", "s14", "s43"]], [["build", "s12", "tuner"], ["link", "s11", "s12"], ["first", "s11", "s12"], ["link", "s12", "s43"]], [["build", "s33", "echo"], ["unlink", "s14", "s43"], ["link", "s14", "s33"], ["link", "s33", "s43"], ["link", "s33", "s24"]], [], [], [], []],
    // The book full by turn 6, with an Instant link to the Vault, and five parts at most.
    best: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s40"]], [["build", "s14", "tuner"], ["link", "s04", "s14"], ["link", "s14", "s43"]], [["build", "s33", "echo"], ["unlink", "s14", "s43"], ["link", "s14", "s33"], ["link", "s33", "s43"]], [["build", "s12", "tuner"], ["link", "s11", "s12"], ["first", "s11", "s12"], ["link", "s12", "s43"], ["link", "s33", "s24"]], [["build", "s13", "tuner"], ["link", "s04", "s13"], ["link", "s13", "s24"]], [["upgrade", "s12", "s43", "instant"]], [], []],
  },
  e5b: {
    // The Kiln's link kept on the last turn: the faults bite once.
    win: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s01", "s11"], ["link", "s11", "s42"], ["link", "s20", "s42"]], [["build", "s24", "tuner"], ["link", "s04", "s24"], ["link", "s24", "s44"]], [["upgrade", "s11", "s42", "insulated"]], [], [["upgrade", "s24", "s44", "insulated"]], [["link", "s04", "s42"]], [["upgrade", "s20", "s42", "insulated"]], []],
    // Fed two ways, Insulated against the storms, and the last fault dodged.
    best: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s01", "s11"], ["link", "s11", "s42"], ["link", "s20", "s42"]], [["build", "s24", "tuner"], ["link", "s04", "s24"], ["link", "s24", "s44"]], [["upgrade", "s11", "s42", "insulated"]], [], [["upgrade", "s24", "s44", "insulated"]], [["link", "s04", "s42"]], [["upgrade", "s20", "s42", "insulated"]], [["unlink", "s04", "s42"]]],
  },
  e6: {
    // Guildmaster Pell's own replay: four plain parts, every goal met.
    win: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s40"]], [["build", "s14", "tuner"], ["link", "s04", "s14"], ["link", "s14", "s44"]], [["build", "s12", "binder"], ["link", "s00", "s12"], ["link", "s02", "s12"], ["link", "s12", "s40"]], [["build", "s23", "tuner"], ["link", "s12", "s23"], ["first", "s12", "s23"], ["link", "s23", "s44"]], [], [], [], []],
    // Three parts: a Binder, a Tuner, and an Echo on the Bell's line.
    best: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s40"]], [["build", "s14", "tuner"], ["link", "s04", "s14"], ["link", "s14", "s44"]], [["build", "s24", "echo"], ["unlink", "s14", "s44"], ["link", "s14", "s24"], ["link", "s24", "s44"]], [], [], [], [], []],
  },
  e7: {
    // A Living Core, a Clockwork of Time and a Thinking Ecosystem in one fold, but never three deep.
    win: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s40"]], [["build", "s12", "tuner"], ["link", "s11", "s12"], ["first", "s11", "s12"], ["link", "s12", "s44"]], [["build", "s20", "catalyst"], ["link", "s12", "s20"], ["first", "s12", "s20"]], [["build", "s21", "binder"], ["link", "s00", "s21"], ["link", "s02", "s21"], ["unlink", "s12", "s20"], ["unlink", "s11", "s12"]], [["build", "s22", "synchronizer"], ["link", "s12", "s22"], ["upgrade", "s12", "s22", "instant"], ["link", "s21", "s22"], ["link", "s22", "s42"]], [["link", "s21", "s12"], ["filter", "s21", "s12", "signal"], ["upgrade", "s21", "s22", "twoway"]], [["fold", ["s22", "s12", "s21"]]], [["unlink", "s22", "s44"], ["build", "s23", "splitter"], ["link", "s04", "s23"], ["link", "s23", "s22"]], [["fold", ["s22", "s23"]]], [["unlink", "s22", "s42"], ["build", "s32", "splitter"], ["link", "s04", "s32"], ["link", "s32", "s22"]], []],
    // One fold earns three Wonders; folded twice more, three deep, it earns the fourth.
    best: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s40"]], [["build", "s12", "tuner"], ["link", "s11", "s12"], ["first", "s11", "s12"], ["link", "s12", "s44"]], [["build", "s20", "catalyst"], ["link", "s12", "s20"], ["first", "s12", "s20"]], [["build", "s21", "binder"], ["link", "s00", "s21"], ["link", "s02", "s21"], ["unlink", "s12", "s20"], ["unlink", "s11", "s12"]], [["build", "s22", "synchronizer"], ["link", "s12", "s22"], ["upgrade", "s12", "s22", "instant"], ["link", "s21", "s22"], ["link", "s22", "s42"]], [["link", "s21", "s12"], ["filter", "s21", "s12", "signal"], ["upgrade", "s21", "s22", "twoway"]], [["fold", ["s22", "s12", "s21"]]], [["unlink", "s22", "s44"], ["build", "s23", "splitter"], ["link", "s04", "s23"], ["link", "s23", "s22"]], [["fold", ["s22", "s23"]]], [["unlink", "s22", "s42"], ["build", "s32", "splitter"], ["link", "s04", "s32"], ["link", "s32", "s22"]], [["fold", ["s22", "s32"]]]],
  },
  eg: {
    // Three Wonders folded, then folded again, but not three deep: no Heartspring.
    win: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s40"], ["link", "u02", "u42"], ["upgrade", "u02", "u42", "insulated"]], [["build", "s12", "tuner"], ["link", "s11", "s12"], ["first", "s11", "s12"], ["link", "s12", "s44"]], [["link", "s04", "s40"]], [], [], [], [["build", "s13", "lens"], ["unlink", "s12", "s44"], ["link", "s12", "s13"], ["link", "s13", "s44"], ["link", "s04", "s12"]], [["build", "s32", "splitter"], ["link", "s12", "s34"]], [["build", "s20", "catalyst"]], [["build", "s23", "splitter"]], [["build", "s21", "binder"], ["link", "s00", "s21"], ["link", "s02", "s21"], ["unlink", "s11", "s12"], ["link", "s12", "s20"], ["first", "s12", "s20"]], [["build", "s22", "synchronizer"], ["unlink", "s12", "s20"], ["link", "s21", "s22"], ["first", "s12", "s34"]], [["link", "s12", "s22"], ["upgrade", "s12", "s22", "instant"], ["link", "s22", "s42"]], [["unlink", "s04", "s12"], ["link", "s21", "s12"], ["filter", "s21", "s12", "signal"], ["upgrade", "s21", "s22", "twoway"], ["unlink", "s12", "s13"], ["unlink", "s12", "s34"]], [["fold", ["s22", "s12", "s21"]], ["link", "s04", "s23"], ["link", "s23", "s22"], ["upgrade", "s22", "s42", "insulated"]], [["fold", ["s22", "s23"]], ["link", "s04", "s32"], ["unlink", "s00", "s22"], ["link", "s32", "s22"]], [], []],
    // The old works unwound without a burst, Fine Signals by day and the Lantern by night, then three Wonders in one fold, folded three deep: the Heartspring.
    best: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s40"], ["link", "u02", "u42"], ["upgrade", "u02", "u42", "insulated"]], [["build", "s12", "tuner"], ["link", "s11", "s12"], ["first", "s11", "s12"], ["link", "s12", "s44"]], [["link", "s04", "s40"]], [], [], [], [["build", "s13", "lens"], ["unlink", "s12", "s44"], ["link", "s12", "s13"], ["link", "s13", "s44"], ["link", "s04", "s12"]], [["build", "s32", "splitter"], ["link", "s12", "s34"]], [["build", "s20", "catalyst"]], [["build", "s23", "splitter"]], [["build", "s21", "binder"], ["link", "s00", "s21"], ["link", "s02", "s21"], ["unlink", "s11", "s12"], ["link", "s12", "s20"], ["first", "s12", "s20"]], [["build", "s22", "synchronizer"], ["unlink", "s12", "s20"], ["link", "s21", "s22"], ["first", "s12", "s34"]], [["link", "s12", "s22"], ["upgrade", "s12", "s22", "instant"], ["link", "s22", "s42"]], [["unlink", "s04", "s12"], ["link", "s21", "s12"], ["filter", "s21", "s12", "signal"], ["upgrade", "s21", "s22", "twoway"], ["unlink", "s12", "s13"], ["unlink", "s12", "s34"]], [["fold", ["s22", "s12", "s21"]], ["link", "s04", "s23"], ["link", "s23", "s22"], ["upgrade", "s22", "s42", "insulated"]], [["fold", ["s22", "s23"]], ["link", "s04", "s32"], ["unlink", "s00", "s22"], ["link", "s32", "s22"]], [["fold", ["s22", "s32"]]], []],
  },
  // The Hours (1.25.0).
  h1: {
    // Lamps left dark one night.
    win: [[["build", "s12", "binder"], ["link", "s01", "s12"], ["link", "s03", "s12"], ["link", "s12", "s30"]], [["build", "s21", "reservoir"], ["link", "s01", "s21"], ["link", "s21", "s32"]], [], [["build", "s23", "tuner"], ["link", "s12", "s23"], ["first", "s12", "s23"], ["link", "s23", "s34"]], [], [], []],
    // Every Lamp lit and fifteen sold.
    best: [[["build", "s12", "binder"], ["link", "s01", "s12"], ["link", "s03", "s12"], ["link", "s12", "s30"]], [["build", "s21", "reservoir"], ["link", "s01", "s21"], ["link", "s21", "s32"]], [["build", "s23", "tuner"], ["link", "s12", "s23"], ["first", "s12", "s23"], ["link", "s23", "s34"]], [["build", "s13", "binder"], ["link", "s01", "s13"], ["link", "s03", "s13"], ["link", "s13", "s30"]], [], [["first", "s01", "s21"]], []],
  },
  h2: {
    // Steam lost at the whistle.
    win: [[["build", "s11", "press"], ["link", "s02", "s11"], ["link", "s00", "s11"], ["link", "s11", "s34"], ["upgrade", "s11", "s34", "reinforced"], ["link", "s00", "s30"]], [["link", "s04", "s11"]], [], [], [["upgrade", "s02", "s11", "reinforced"]], [], []],
    // Nothing seized, and no Steam lost.
    best: [[["build", "s11", "press"], ["link", "s02", "s11"], ["link", "s00", "s30"]], [["link", "s00", "s11"], ["wait", "s00", "s11", 2], ["link", "s11", "s34"], ["upgrade", "s11", "s34", "reinforced"], ["link", "s04", "s11"]], [], [["upgrade", "s00", "s30", "reinforced"]], [["upgrade", "s02", "s11", "reinforced"], ["wait", "s00", "s11", 1], ["first", "s00", "s11"]], [], []],
  },
  h3: {
    // The Quarry found, but Steam lost.
    win: [[["build", "s13", "lantern"]], [["build", "s12", "binder"], ["link", "s04", "s12"], ["link", "s22", "s12"], ["link", "s12", "s30"]], [["build", "s23", "press"], ["link", "s22", "s23"], ["first", "s22", "s23"], ["link", "s00", "s23"], ["wait", "s00", "s23", 2], ["link", "s23", "s34"], ["upgrade", "s23", "s34", "reinforced"]], [["first", "s22", "s12"]], [["first", "s22", "s23"], ["upgrade", "s22", "s23", "reinforced"], ["wait", "s00", "s23", 1]], [], []],
    // Day and night filters, and no Steam lost.
    best: [[["build", "s13", "lantern"]], [["build", "s12", "binder"], ["link", "s04", "s12"], ["link", "s22", "s12"], ["link", "s12", "s30"]], [["build", "s23", "press"], ["link", "s22", "s23"], ["first", "s22", "s23"], ["link", "s00", "s23"], ["wait", "s00", "s23", 2], ["link", "s23", "s34"], ["upgrade", "s23", "s34", "reinforced"]], [["filter", "s22", "s23", "charge"], ["filter", "s00", "s23", "matter"]], [["filter", "s22", "s23", null], ["filter", "s00", "s23", null], ["wait", "s00", "s23", 1], ["upgrade", "s22", "s23", "reinforced"]], [["filter", "s22", "s23", "charge"], ["filter", "s00", "s23", "matter"]], [["filter", "s22", "s23", null], ["filter", "s00", "s23", null], ["wait", "s00", "s23", 1]]],
  },
  h4: {
    // Fine short by the end.
    win: [[["link", "s00", "s10"], ["link", "u10", "u30"], ["build", "s23", "binder"], ["link", "s00", "s23"], ["link", "u04", "u24"], ["link", "s24", "s23"]], [["build", "s21", "lens"], ["link", "s23", "s21"], ["link", "s21", "s30"]], [["build", "s13", "reservoir"], ["link", "s24", "s13"], ["link", "s13", "s23"]], [], [], []],
    // Four Fine, and every goal.
    best: [[["link", "s00", "s10"], ["link", "u10", "u30"], ["build", "s23", "binder"], ["link", "s00", "s23"], ["link", "u04", "u24"], ["link", "s24", "s23"]], [["link", "s23", "s30"], ["build", "s13", "reservoir"], ["link", "s24", "s13"], ["link", "s13", "s23"]], [["build", "s21", "lens"], ["unlink", "s23", "s30"], ["link", "s23", "s21"], ["link", "s21", "s30"]], [], [], []],
  },
  h5: {
    // The fourth beat kept only twice.
    win: [[["link", "s00", "s40"], ["build", "s12", "binder"], ["link", "s00", "s12"], ["link", "s04", "s12"]], [["build", "s20", "lens"], ["unlink", "s00", "s40"], ["link", "s00", "s20"], ["link", "s20", "s40"]], [["build", "s33", "tuner"], ["link", "s12", "s33"], ["link", "s33", "s44"]], [], [], []],
    // Three chimes kept on the fourth beat.
    best: [[["link", "s00", "s40"], ["build", "s12", "binder"], ["link", "s00", "s12"], ["link", "s04", "s12"]], [["build", "s20", "lens"], ["unlink", "s00", "s40"], ["link", "s00", "s20"], ["link", "s20", "s40"], ["wait", "s00", "s20", 3]], [["build", "s33", "tuner"], ["link", "s12", "s33"], ["link", "s33", "s44"], ["wait", "s00", "s20", 1], ["wait", "s20", "s40", 3]], [], [], []],
  },
  h6: {
    // A Relay where the Echo should be: nothing echoed, and Stability lost.
    win: [[["build", "s01", "binder"], ["link", "s00", "s01"], ["link", "s04", "s01"], ["link", "s01", "s30"]], [["build", "s02", "relay"], ["link", "s01", "s02"], ["first", "s01", "s02"], ["link", "s02", "s30"]], [["build", "s22", "sentry"]], [["build", "s13", "tuner"], ["link", "s14", "s13"], ["link", "s13", "s34"]], [], [], []],
    // An Echo and a Sentry: nothing chewed.
    best: [[["build", "s01", "binder"], ["link", "s00", "s01"], ["link", "s04", "s01"], ["link", "s01", "s30"]], [["build", "s02", "echo"], ["link", "s01", "s02"], ["first", "s01", "s02"], ["link", "s02", "s30"]], [["build", "s22", "sentry"]], [["build", "s13", "tuner"], ["link", "s14", "s13"], ["link", "s13", "s34"]], [], [], []],
  },
  h7: {
    // The ledger closed late.
    win: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s40"], ["link", "s04", "s24"]], [["build", "s33", "tuner"], ["link", "s11", "s33"], ["link", "s33", "s44"]], [], [], [], []],
    // The ledger by turn 4, three parts at most.
    best: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s40"], ["link", "s04", "s24"]], [["build", "s33", "tuner"], ["link", "s11", "s33"], ["first", "s11", "s33"], ["link", "s33", "s44"]], [["build", "s13", "binder"], ["link", "s00", "s13"], ["link", "s02", "s13"], ["link", "s13", "s33"], ["link", "s13", "s40"]], [], [], []],
  },
  h8: {
    // The old Boiler kept, but a change too many.
    win: [[["upgrade", "s12", "s44", "reinforced"], ["link", "s00", "s20"], ["link", "s00", "s40"]], [], [], []],
    // Five changes, all on turn 1: Stability 3 and ◆18.
    best: [[["upgrade", "s12", "s44", "reinforced"], ["link", "s00", "s20"], ["wait", "s00", "s20", 3], ["first", "s00", "s20"], ["link", "s00", "s40"]], [], [], []],
  },
  h9: {
    // Every rhythm, but the fog not cleared.
    win: [[["link", "s00", "s30"], ["build", "s21", "lantern"]], [["wait", "s00", "s30", 2], ["build", "s23", "binder"]], [["wait", "s00", "s30", 1], ["link", "s00", "s23"], ["link", "s24", "s23"], ["link", "s23", "s34"], ["wait", "s23", "s34", 3]], [["wait", "s00", "s30", 2]], [["wait", "s00", "s30", 1], ["wait", "s23", "s34", 2]], [["wait", "s23", "s34", 3]]],
    // Every rhythm, and a Lantern finds every site.
    best: [[["link", "s00", "s30"], ["build", "s21", "lantern"]], [["wait", "s00", "s30", 2], ["build", "s23", "binder"]], [["wait", "s00", "s30", 1], ["link", "s00", "s23"], ["link", "s24", "s23"], ["link", "s23", "s34"], ["wait", "s23", "s34", 3], ["build", "s13", "lantern"]], [["wait", "s00", "s30", 2], ["wait", "s00", "s23", 2]], [["wait", "s00", "s30", 1], ["wait", "s23", "s34", 1], ["wait", "s00", "s23", 1]], [["wait", "s23", "s34", 3]]],
  },
  h10: {
    // Four parts, but no Clockwork of Time.
    win: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s40"]], [["build", "s22", "tuner"], ["link", "s11", "s22"], ["first", "s11", "s22"], ["link", "s22", "s44"]], [["fold", ["s11", "s22"]]], [["build", "s33", "synchronizer"], ["unlink", "s11", "s40"], ["link", "s04", "s33"], ["wait", "s04", "s33", 3], ["link", "s11", "s33"], ["link", "s33", "s42"], ["upgrade", "s33", "s42", "insulated"]], [], []],
    // An Instant link folded in: the Clockwork of Time.
    best: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s40"]], [["build", "s22", "tuner"], ["link", "s11", "s22"], ["first", "s11", "s22"], ["upgrade", "s11", "s22", "instant"], ["link", "s22", "s44"]], [["fold", ["s11", "s22"]]], [["build", "s33", "synchronizer"], ["unlink", "s11", "s40"], ["link", "s04", "s33"], ["link", "s11", "s33"], ["first", "s11", "s33"], ["link", "s33", "s42"], ["upgrade", "s33", "s42", "insulated"]], [], []],
  },
  h11: {
    // The Binder seizes once.
    win: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s04", "s11"], ["link", "s11", "s30"]], [["link", "u00", "u23"]], [["link", "u00", "u10"], ["link", "s10", "s11"], ["first", "u00", "u10"]], [["first", "u00", "u23"], ["build", "u13", "sentry"]], [], [["first", "u00", "u10"]], []],
    // A second Binder takes over, and the Oil follows it.
    best: [[["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s04", "s11"], ["link", "s11", "s30"]], [["link", "u00", "u23"]], [["link", "u00", "u10"], ["link", "s10", "s11"], ["first", "u00", "u10"]], [["first", "u00", "u23"], ["build", "u13", "sentry"]], [["build", "s13", "binder"], ["unlink", "s00", "s11"], ["unlink", "s04", "s11"], ["link", "s00", "s13"], ["link", "s04", "s13"], ["link", "s13", "s30"]], [["first", "u00", "u10"], ["unlink", "s10", "s11"], ["link", "s10", "s13"]], []],
  },
  h12: {
    // The Lamp dark on the chime nights.
    win: [[["link", "s04", "s40"], ["build", "s12", "binder"], ["link", "s00", "s12"], ["link", "s02", "s12"], ["link", "s12", "s42"]], [["build", "s23", "tuner"], ["link", "s12", "s23"], ["link", "s23", "s44"], ["first", "s12", "s23"]], [["filter", "s12", "s23", "charge"]], [["filter", "s12", "s23", null], ["first", "s12", "s23"]], [["filter", "s12", "s23", "charge"], ["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s42"]], [["filter", "s12", "s23", null], ["filter", "s23", "s44", "charge"], ["build", "s21", "synchronizer"], ["link", "s21", "s20"], ["upgrade", "s21", "s20", "insulated"], ["unlink", "s11", "s42"], ["link", "s11", "s21"], ["wait", "s11", "s21", 3], ["link", "s23", "s21"], ["first", "s12", "s23"]], [["filter", "s23", "s44", null], ["first", "s23", "s21"]], [["filter", "s23", "s44", "charge"]], [["filter", "s23", "s44", null]], [["filter", "s23", "s44", "charge"]]],
    // Day and night filters on both movements: ◆29.
    best: [[["link", "s04", "s40"], ["build", "s12", "binder"], ["link", "s00", "s12"], ["link", "s02", "s12"], ["link", "s12", "s42"]], [["build", "s23", "tuner"], ["link", "s12", "s23"], ["link", "s23", "s44"], ["first", "s12", "s23"]], [["filter", "s12", "s23", "charge"]], [["filter", "s12", "s23", null], ["first", "s12", "s23"]], [["filter", "s12", "s23", "charge"], ["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s42"]], [["filter", "s12", "s23", null], ["filter", "s23", "s44", "charge"], ["build", "s21", "synchronizer"], ["link", "s21", "s20"], ["upgrade", "s21", "s20", "insulated"], ["unlink", "s11", "s42"], ["link", "s11", "s21"], ["wait", "s11", "s21", 3], ["link", "s23", "s21"], ["first", "s12", "s23"]], [["filter", "s23", "s44", null], ["filter", "s12", "s42", "charge"], ["first", "s23", "s21"]], [["filter", "s23", "s44", "charge"], ["filter", "s12", "s42", null]], [["filter", "s23", "s44", null], ["filter", "s12", "s42", "charge"], ["first", "s23", "s21"]], [["filter", "s23", "s44", "charge"], ["filter", "s12", "s42", null]]],
  },
};
