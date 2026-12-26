// SPOILERS. Taking down the player's own house, on paper. Nothing in it has to be
// done in any order, so it can always be done. But each of the seven leaves when
// their room goes, and it's noted whether what they had asked for was still so.
import { building } from "../../app/palimpsest/engine/bare.js";
import { holds } from "../../app/palimpsest/engine/rules.js";

// `sheet`: the house as it's saved. Rooms of one kind are numbered.
export function farewells(content, sheet) {
  const seen = {};
  const entries = Object.fromEntries(sheet.slice(1).map((r) => { const n = (seen[r.plate] = (seen[r.plate] || 0) + 1); return [r.plate + (n > 1 ? n : ""), r]; }));
  const b = building(content, sheet[0], entries, {});
  // The table is for all of them, and isn't anybody's.
  const wishes = content.wishes.filter((w) => w.id !== "table").map((w) => ({ id: w.id, room: b.names.indexOf(w.plate), when: w.when }));
  const lorne = wishes.find((w) => w.id === "lorne");
  // Miss Lorne asked for somebody behind each of her doors. Now it's the other way
  // about: she wants to be the last to leave.
  const pleased = (mask, w) => (w === lorne ? wishes.every((o) => o === w || !((mask >> o.room) & 1)) : holds(b.at(mask).facts, w.when));
  const glad = (mask, i) => { const w = wishes.find((o) => o.room === i); return !!w && pleased(mask, w); };
  const memo = new Map([[0, 0]]);
  // The most of them that can leave glad.
  const best = (mask = b.full) => {
    if (!memo.has(mask)) memo.set(mask, Math.max(-Infinity, ...b.lifts(mask).map((i) => (glad(mask, i) ? 1 : 0) + best(b.without(mask, i)))));
    return memo.get(mask);
  };
  return { ...b, wishes, glad, best };
}
