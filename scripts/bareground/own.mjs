// SPOILERS. Taking down the player's own house: how many of the seven can leave with
// what they had asked for, at best.
import { CONTENT } from "../../app/palimpsest/content/index.js";
import { ownField } from "../../app/palimpsest/engine/bare-end.js";
import { holds } from "../../app/palimpsest/engine/rules.js";

export function farewells(sheet, cut = []) {
  const { b, rooms, content } = ownField(CONTENT, { sheet, cut });
  const glad = (mask, i) => content.wishes.some((w) => w.plate === rooms[b.names[i]].plate && holds(b.at(mask).facts, w.when));
  const memo = new Map([[0, 0]]);
  const best = (mask = b.full) => {
    if (!memo.has(mask)) memo.set(mask, Math.max(-Infinity, ...b.lifts(mask).map((i) => (glad(mask, i) ? 1 : 0) + best(b.without(mask, i)))));
    return memo.get(mask);
  };
  return { ...b, wishes: content.wishes, glad, best };
}
