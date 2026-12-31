// What the boat can be fitted with, one at a time. Each fitting changes the boat a little and
// brings two kinds of passenger who board for nothing else. They're harder to please than the
// usual crowd, and pay more for it. The words are in words.js.
//   brings  who comes for it, and how many
//   for     whose places on the quay they take, in this order, so a crowd is always the same size
//   gone    seats it takes up
//   cabin   the seats in it
//   bears   how much further the boat can lean
// A code counts them in this order, so it can't change (save.js has the same list).
export const FITTINGS = {
  stove: { brings: { swimmer: 5, snowman: 3 }, for: ["gambler", "smith", "clerk"], gone: [6] },
  cabin: { brings: { duchess: 3, poodle: 3 }, for: ["gambler", "clerk", "twin"], cabin: [3, 4] },
  keel: { brings: { elephant: 3, mouse: 4 }, for: ["smith", "twin", "clerk"], bears: 2 },
  pump: { brings: { plumber: 4, bride: 3 }, for: ["gambler", "clerk", "sleeper"] },
};
