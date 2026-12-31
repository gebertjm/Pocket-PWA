// What Last Ferry says. Who's who is by the names in rules.js.
import { FITTINGS } from "./fittings.js";
import { KINDS, crowd, oneIn, waveBrings } from "./rules.js";

export const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const coins = (n) => count(n, "coin");
export const a = (kind) => `${/^[aeiou]/.test(kind) ? "an" : "a"} ${kind}`;

export const WHO = {
  twin: "Pays 1, or 4 beside another twin.",
  goose: "Pays 3. Nobody beside it pays, except another goose.",
  goat: "Pays 4. If another goat is aboard they fight, and 3 drops come in.",
  clerk: "Pays 2, no fuss.",
  fiddler: "Pays 1 for each passenger beside them.",
  smuggler: "Pays 6, or nothing if an inspector is aboard.",
  inspector: "Pays 2. Calms geese beside them, and any goat you seat beside them.",
  gambler: "Pays 1 for every gambler aboard, themselves too.",
  sleeper: "Pays 5, and takes two seats side by side.",
  smith: "Pays 5, and is very heavy.",
  baker: "Pays 7, less 1 for each passenger who boards after them.",
  pilot: "Pays 2. The boat can lean 2 further with them aboard.",
  hermit: "Pays 2 for each free seat beside them.",
  reporter: "Pays 1 for each different kind of passenger aboard.",
  child: "Pays 5 in an outside seat, and nothing anywhere else.",
  fisher: "Pays 2, and 2 more for each drop of water in the boat.",
  balloonist: "Pays 2. Balloons lift their side by 2 instead of weighing it down.",
  cat: "Pays 4. Picks its own seat, beside as many passengers as it can.",
  swimmer: "Pays 8 beside the stove, and 1 anywhere else.",
  snowman: "Pays 9, less 2 for each neighbour. Nothing beside the stove.",
  duchess: "Pays 10 in the cabin, and 1 anywhere else.",
  poodle: "Pays 2, or 6 beside a duchess.",
  elephant: "Pays 18, or nothing beside a mouse. Takes two seats.",
  mouse: "Pays 3, and weighs nothing at all.",
  plumber: "Pays 3, and pumps out a drop of water before they sit down.",
  bride: "Pays 14 if the boat is dry, and nothing with any water in it.",
  judge: "Pays 12, or nothing with more than 8 aboard.",
  reveller: "Pays 1 for each passenger already aboard.",
  pirate: "Pays 2 for each step of lean, counted as they sit down.",
  acrobat: "Pays 8 if the boat is level as they sit down, or else 2.",
  granny: "Pays 2, or 12 at the long table when every seat at it is taken.",
  cook: "Pays 2 for each different kind of passenger beside them.",
  farmer: "Pays 2 for each goat and goose aboard.",
  fox: "Pays 8, or nothing with a goat or goose aboard outside the pen.",
};

// Each landing, by the names in landings.js. `about` is what's different there, for its own
// page and before the first night from it, and `rule` is the same for the rules on the boat.
export const PLACES = {
  home: { name: "The home quay", at: "the home quay", about: "Your own quay, where every passenger you know turns up sooner or later. The nightly crossing always sails from here." },
  mill: { name: "Mill Stairs", at: "Mill Stairs", about: "The night steamer passes here, on time. Its wave comes on every 6th wait on the first crossing, every 4th on the second and every 3rd on the third, and there are no others.", rule: ["The steamer’s wave", "comes on every 6th wait on the first crossing, every 4th on the second and every 3rd on the third. There are no others. A wave brings a drop, and one more for every 3 of lean."] },
  yard: { name: "The Boatyard", at: "the Boatyard", about: "The water is sheltered, so there are no waves at all. The boat is a narrow one built for racing, and can lean 3 less than yours.", rule: ["A narrow boat", "on sheltered water. There are no waves, but it can lean 3 less than your own boat."] },
  rock: { name: "Hermit Rock", at: "Hermit Rock", about: "You sail from here, with a mast where the middle seat would be. The boat can lean 1 more than yours.", rule: ["The mast", "stands where the middle seat would be, and nobody can sit there. The boat can lean 1 more than your own."] },
  light: { name: "The Lighthouse", at: "the Lighthouse", about: "The wind gets up while you wait. A wave is 1 in 15, then 1 in 11, then 1 in 8, and each passenger aboard takes 1 off that.", rule: ["The wind gets up", "while you wait. A wave is 1 in 15 on the first crossing, 1 in 11 on the second and 1 in 8 on the third, less 1 for each passenger aboard. It brings a drop, and one more for every 3 of lean."] },
  sands: { name: "The Sands", at: "the Sands", about: "Small waves, and plenty of them: 1 in 6, then 1 in 4, then 1 in 3. Each brings only one drop, however far the boat leans.", rule: ["Small waves, and plenty:", "1 in 6 on the first crossing, 1 in 4 on the second, 1 in 3 on the third. Each brings only one drop, however far the boat leans."] },
  eel: { name: "Eel Bank", at: "Eel Bank", about: "The only boat here leaks, so every crossing starts with a drop in it. It can lean 2 more than yours, and waves are rarer: 1 in 20, then 1 in 14, then 1 in 9.", rule: ["The boat leaks,", "so every crossing starts with a drop in it. It can lean 2 more than your own. A wave is 1 in 20 on the first crossing, 1 in 14 on the second and 1 in 9 on the third, and brings a drop, and one more for every 3 of lean."] },
  fair: { name: "Fairground Pier", at: "Fairground Pier", about: "A current runs under the pier. It leans the boat 3 to the right before anybody has sat down.", rule: ["The current", "leans the boat 3 to the right before anybody has sat down."] },
  isle: { name: "Cat Island", at: "Cat Island", about: "The boat has two hulls and nothing between them, so there are no middle seats. It can lean 2 more than yours.", rule: ["Two hulls,", "with nothing between them, so there are no middle seats. The boat can lean 2 more than your own."] },
};
// Each fitting, by the names in fittings.js, in the same way.
export const FITTED = {
  stove: { name: "The stove", at: "the stove", about: "A small iron stove, in place of the seat left of the middle. It’s the warmest spot on the estuary, which suits some more than others.", rule: ["The stove", "stands in place of a seat. The seats beside it are the warm ones."] },
  cabin: { name: "The cabin", at: "the cabin", about: "Curtains and cushions around the two seats at the front on the right. Anybody can sit there. Not everybody will sit anywhere else.", rule: ["The cabin", "is the two seats at the front on the right. Anybody can sit in it."] },
  keel: { name: "The deep keel", at: "the deep keel", about: "A great weight of lead under the boat, which can lean 2 further with it. Word gets round among the larger passengers, and the smallest.", rule: ["The deep keel", "lets the boat lean 2 further."] },
  pump: { name: "The pump", at: "the pump", about: "A brass pump that can take water out again, in the right hands. A dry boat is worth a lot to somebody in white.", rule: ["The pump", "takes a drop of water out whenever a plumber boards, if there is one."] },
  clock: { name: "The clock", at: "the clock", about: "A brass clock on a post. It changes nothing about the boat, but some pay well to be home early, and some are never on time.", rule: ["The clock", "changes nothing about the boat. It’s for those who watch it, and those who don’t."] },
  sail: { name: "The sail", at: "the sail", about: "A small brown sail that steadies the boat. A wave brings only one drop with it, however far the boat leans.", rule: ["The sail", "steadies the boat, so a wave brings only one drop, however far it leans. Pirates and acrobats pay by how it leans as they sit down, whatever it does later."] },
  table: { name: "The long table", at: "the long table", about: "A table along the middle row. Everybody sitting at it is beside everybody else at it, for better or worse.", rule: ["The long table", "runs along the middle row. Everybody sitting at it is beside everybody else at it."] },
  pen: { name: "The pen", at: "the pen", about: "A pen around the seat at the back on the far left. A goat in it doesn’t fight and a goose in it bothers nobody, but neither of them pays.", rule: ["The pen", "is the seat at the back on the far left. A goat in it doesn’t fight and a goose in it bothers nobody, but neither of them pays."] },
};
export const broughtBy = (fit) => Object.keys(FITTINGS[fit].brings);
export const withFit = (fit) => (fit ? ` with ${FITTED[fit].at}` : "");

// Who boards only there, and which of the usual crowd doesn't.
export const guestOf = (from) => Object.keys(crowd(from)).find((kind) => !KINDS[kind].many);
export const missing = (from) => Object.keys(KINDS).filter((kind) => KINDS[kind].many && !crowd(from)[kind]);

export const manyOf = (n, kind) => count(n, kind, { goose: "geese", child: "children", snowman: "snowmen", duchess: "duchesses", mouse: "mice", granny: "grannies", fox: "foxes" }[kind]);
export const SIZES = ["small", "middling", "big"];
const WATERS = ["calm", "choppy", "rough"];
export const waterOf = (from, crossing) => (from === "yard" ? "sheltered" : WATERS[crossing]);
export const crossingOf = (from, crossing) => (from === "yard" ? ["First", "Second", "Third"][crossing] : cap(WATERS[crossing]));
export const LOST_TO = { wave: "a wave", goats: "a goat fight", lean: "the lean" };
export const SEAT_NAMES = ["far left", "left", "middle", "right", "far right"];

export const HOW = [
  "People queue on the quay, and you see only an outline of who’s next. Find each of them a seat.",
  "Then choose: cast off with the fares you have, or wait for one more. Three crossings make a night.",
  "The boat leans towards the heavier side. Lean too far and water comes in. So does a wave, now and then, while you wait.",
  "Four drops of water lose the crossing, and every fare on it.",
];
const RULES = [
  ["One seat, then one choice.", "After each passenger, cast off and keep the fares, or wait for one more. Three crossings make a night."],
  ["Leaning lets water in.", "Weight counts double in an outside seat and not at all in the middle. A light boat can lean 6. Every 4 of weight aboard takes 1 off that."],
  ["Four drops lose the crossing,", "and every fare on it. Each step past the safe lean is a drop whenever somebody sits. The four boxes under the boat show what let each drop in."],
  ["Waves come when you wait:", "1 in 12 on the first crossing, 1 in 8 on the second, 1 in 5 on the third. A wave brings a drop, and one more for every 3 of lean."],
  ["A fuller boat pays more.", "From the eighth passenger on, each adds 3 coins on top of their fare."],
  ["“Beside” means", "left, right, in front or behind. Nobody is turned away, and nobody changes seat."],
];
// The rules at a landing, with the fitting's and its own first. Some of them stand in for the one about waves.
const OWN_WAVES = ["mill", "yard", "light", "sands", "eel"];
export function rulesAt(from, fit = "") {
  const water = [...(PLACES[from].rule ? [PLACES[from].rule] : []), ...RULES.filter((r) => r !== RULES[3] || !OWN_WAVES.includes(from))];
  // With a sail a wave is a drop, and no more for how the boat leans.
  return [...(fit ? [FITTED[fit].rule] : []), ...(FITTINGS[fit]?.flat ? water.map(([lead, rest]) => [lead, rest.replace(", and one more for every 3 of lean", "")]) : water)];
}

// What waiting now could bring: `text`, and what a wave `brings` if one could come.
export function waveSays(g) {
  const n = oneIn(g);
  const brings = `brings ${count(waveBrings(g.boat), "drop")}.`;
  if (n === 1) return { text: "The steamer is due, and ", brings };
  if (g.from === "yard") return { text: "There are no waves here." };
  if (n === Infinity) { let more = 1; while (oneIn({ ...g, boat: { ...g.boat, who: Array(g.boat.who.length + more) } }) !== 1) more++; return { text: `${count(more, "quiet wait")} before the steamer.` }; }
  return { text: `A wave is 1 in ${n}, and `, brings };
}

// How the boat sits, and how much more it can take.
export const leaning = (lean) => (lean ? `leans ${Math.abs(lean)} ${lean < 0 ? "left" : "right"}` : "level");
export const bears = (most) => (most > 0 ? `safe up to ${most}` : most ? "too heavy" : "must be level");

const CAUSE = { wave: "A wave", goats: "The goats fought", lean: "The boat dipped" };
export const cameIn = (drops) => `${CAUSE[drops.includes("goats") ? "goats" : drops[0]]}: ${count(drops.length, "drop")} in.`;
export const PUMPED = "The plumber pumps a drop out.";
export const atStake = (left, pot) => `${left === 1 ? "One more loses" : `${left} more lose`} all ${coins(pot)}.`;

// Who's on the quay at a landing by size, smallest first, for the list of everybody.
export const everybody = (from, fit) => Object.keys(WHO).filter((kind) => crowd(from, fit)[kind]).sort((x, y) => KINDS[x].size - KINDS[y].size);
