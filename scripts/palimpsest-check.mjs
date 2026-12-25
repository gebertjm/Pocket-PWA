// Checks The Palimpsest's content. Run after changing anything in
// app/palimpsest/content/:  npm run check:palimpsest   (spoils the answers)
import { ANNEXE, BELOW, CONTENT, DEEP, FAIR } from "../app/palimpsest/content/index.js";
import { sheetOf } from "../app/palimpsest/engine/expedition.js";
import { cellName } from "../app/palimpsest/engine/grid.js";
import { facesOf } from "../app/palimpsest/engine/grounds.js";
import { arrangements, check, findLayout, layAll, solvingOrder } from "./palimpsest-checks.mjs";
import { ANNEXE_CLUES, ANNEXE_WHERE, BELOW_CLUES, BELOW_WHERE, CLUES, DEEP_CLUES, DEEP_WHERE, FAIR_WHERE, WHERE } from "./palimpsest-clues.mjs";

for (const [content, clues, where] of [[CONTENT, CLUES, WHERE], [ANNEXE, ANNEXE_CLUES, ANNEXE_WHERE], [BELOW, BELOW_CLUES, BELOW_WHERE], [DEEP, DEEP_CLUES, DEEP_WHERE], [FAIR, {}, FAIR_WHERE]]) {
  console.log(`\n${content.name}`);
  const wrong = check(content, clues, where);
  if (wrong.length) {
    console.log(wrong.map((w) => `✗ ${w}`).join("\n"));
    process.exitCode = 1;
    continue;
  }
  for (const id of solvingOrder(content)) {
    const run = where.plan ? layAll(content, where.plan) : findLayout(content, id);
    console.log(`✓ ${id}: ${facesOf(content).map((face) => sheetOf(face, run).slice(1).map((r) => `${r.plate} ${cellName(r.at)}`).join(", ")).join(" | ")}, ◇${run.coherence} left`);
  }
  if (where.clues) console.log("✓ where rooms stood: one arrangement. Without one of the clues:");
  for (const c of where.clues || []) console.log(`    ${String(arrangements(content, { ...where, clues: where.clues.filter((o) => o !== c) }).length).padStart(3)}  ${c.text}`);
  console.log(`${Object.keys(content.puzzles).length} puzzles, ${content.papers.length} documents: nothing wrong.`);
}
