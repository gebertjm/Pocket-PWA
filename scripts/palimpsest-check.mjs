// Checks The Palimpsest's content. Run after changing anything in
// app/palimpsest/content/:  npm run check:palimpsest   (spoils the answers)
import { CONTENT } from "../app/palimpsest/content/index.js";
import { sheetOf } from "../app/palimpsest/engine/expedition.js";
import { cellName } from "../app/palimpsest/engine/grid.js";
import { check, findLayout, solvingOrder } from "./palimpsest-checks.mjs";
import { CLUES } from "./palimpsest-clues.mjs";

const wrong = check(CONTENT, CLUES);
if (wrong.length) {
  console.log(wrong.map((w) => `✗ ${w}`).join("\n"));
  process.exitCode = 1;
} else {
  for (const id of solvingOrder(CONTENT)) {
    const run = findLayout(CONTENT, id);
    console.log(`✓ ${id}: ${sheetOf(CONTENT, run).slice(1).map((r) => `${r.plate} ${cellName(r.at)}`).join(", ")}, ◇${run.coherence} left`);
  }
  console.log(`${Object.keys(CONTENT.puzzles).length} puzzles, ${Object.keys(CONTENT.documents).length} documents: nothing wrong.`);
}
