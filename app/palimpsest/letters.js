// What the game's page says by itself: a notice when the story calls for one,
// and, for a player who asked for it, a letter when they seem to be stuck. It
// names something they have read, and never says why.
import { groundsOf } from "./engine/grounds.js";
import { holds } from "./engine/rules.js";

const QUIET = 3; // expeditions with nothing new, for each letter

// What the player has learned for good, as facts for a condition.
const factsOf = (notes, world) => ({
  known: new Set(notes.found.map((f) => f.id)),
  attested: new Set(world.attested.map((a) => a.id)),
  solved: (id) => world.solved.some((s) => s.id === id),
});

// The pieces of ground the player has been told of: the first, always, and any
// whose `opens` holds.
export function groundsFound(content, notes, world) {
  const facts = factsOf(notes, world);
  return groundsOf(content).filter((g, i) => i === 0 || (g.opens && holds(facts, g.opens)));
}

export function noticeOf(content, notes, world) {
  const facts = factsOf(notes, world);
  return [...groundsOf(content)].reverse().flatMap((g) => g.notices).find((n) => holds(facts, n.when))?.say || null;
}

// How many expeditions have ended since anything new was found.
export const quietFor = (notes, world) => notes.expeditions - Math.max(0, ...[notes.found, world.attested, world.solved, world.tools].flat().map((x) => x.number));

// The document a letter names now, or null if there is no letter.
export function letterFor(content, notes, world) {
  const quiet = quietFor(notes, world);
  if (!world.letters || quiet < QUIET) return null;
  const facts = factsOf(notes, world);
  const worth = groundsOf(content).flatMap((g) => g.reread).filter((r) => facts.known.has(r.document) && !holds(facts, r.until));
  // Still stuck after three more: another one.
  return worth.length ? worth[(Math.floor(quiet / QUIET) - 1) % worth.length].document : null;
}
