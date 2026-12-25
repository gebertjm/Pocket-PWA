// What the game's page says by itself: a notice when the story calls for one,
// and, for a player who asked for it, a letter when they seem to be stuck. It
// names something they have read, and never says why.
import { groundsOf } from "./engine/grounds.js";
import { keptOf } from "./engine/ink.js";
import { holds } from "./engine/rules.js";

const QUIET = 3; // expeditions with nothing new, for each letter

// What the player has learned for good, as facts for a condition.
export const factsOf = (notes, world) => ({
  kept: keptOf(world),
  known: new Set(notes.found.map((f) => f.id)),
  attested: new Set(world.attested.map((a) => a.id)),
  solved: (id) => world.solved.some((s) => s.id === id),
});

// Whether what comes after the last sheet has begun (content/epilogue.js).
export const begun = (content, notes, world) => Boolean(content.epilogue) && holds(factsOf(notes, world), content.epilogue.opens);
// The sheet between a ground's two, once the player knows of it, or null.
export const middleFound = ({ middle }, notes, world) => (middle && holds(factsOf(notes, world), middle.opens) ? middle : null);

// The pieces of ground the player has been told of: the first, always, and any
// whose `opens` holds.
export function groundsFound(content, notes, world) {
  const facts = factsOf(notes, world);
  return groundsOf(content).filter((g, i) => i === 0 || (g.opens && holds(facts, g.opens)));
}

// `after`: whether what comes after the end has begun.
export function noticeOf(content, notes, world, after = false) {
  const facts = factsOf(notes, world);
  const last = after && content.epilogue.notices.find((n) => holds(facts, n.when));
  return last ? last.say : [...groundsOf(content)].reverse().flatMap((g) => g.notices).find((n) => holds(facts, n.when))?.say || null;
}

// How many expeditions have ended since anything new was found.
export const quietFor = (notes, world) => notes.expeditions - Math.max(0, ...[notes.found, world.attested, world.solved, world.tools].flat().map((x) => x.number));

// What a letter is about now: a document it names, or { lines } if it has words
// of its own, or null if there is no letter. `after`: once the end has been.
export function letterFor(content, notes, world, after = false) {
  const quiet = quietFor(notes, world);
  if (!world.letters || quiet < QUIET) return null;
  const facts = factsOf(notes, world);
  if (after && holds(facts, content.epilogue.until)) return null;
  const worth = (after ? content.epilogue.letters : groundsOf(content).flatMap((g) => g.reread)).filter((r) => (r.lines || facts.known.has(r.document)) && holds(facts, r.when) && !holds(facts, r.until));
  if (!worth.length) return null;
  // Still stuck after three more: another one.
  const next = worth[(Math.floor(quiet / QUIET) - 1) % worth.length];
  return next.document || next;
}
