// A reference run of Fold that meets every goal on every turn. Each turn is a
// list of actions, then the turn is run. Kept passing by fold.test.js; if the
// rules or turns change, play it again rather than loosening the test.
export const FOLD_SOLUTION = [
  // 1. First Cell: a Binder between the sources and the Clinic.
  [["build", "s11", "binder"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s31"]],
  // 2. A Signal: a Tuner, sent to first so its Cell is made in time.
  [["build", "s22", "tuner"], ["link", "s11", "s22"], ["first", "s11", "s22"], ["link", "s22", "s33"]],
  // 3. Two Signals: fold the Binder and Tuner into a Signal Loom.
  [["fold", ["s11", "s22"]], ["unlink", "s11", "s31"]],
  // 4. Separate Ways: a new Binder for the Clinic.
  [["build", "s12", "binder"], ["link", "s01", "s12"], ["link", "s02", "s12"], ["link", "s12", "s31"]],
  // 5. The Spring: a Separator, with only Charge let through to the Forge.
  [["build", "s10", "splitter"], ["link", "s00", "s10"], ["link", "s00", "s31"], ["link", "s10", "s30"], ["filter", "s10", "s30", "charge"]],
  // 6. All at Once: the network already does it.
  [],
  // 7. Three Signals: a Tuner for the Spring's Cell; the Spark feeds the Forge.
  [["build", "s21", "tuner"], ["unlink", "s00", "s10"], ["unlink", "s00", "s31"], ["link", "s00", "s21"], ["link", "s21", "s33"],
    ["unlink", "s01", "s12"], ["link", "s01", "s30"]],
  // 8. The Lighthouse: a second Signal Loom, every port put to work.
  [["install", "s13", "i1"], ["unlink", "s01", "s30"], ["link", "s00", "s10"], ["link", "s01", "s12"], ["link", "s01", "s13"],
    ["link", "s02", "s13"], ["link", "s13", "s33"]],
];
