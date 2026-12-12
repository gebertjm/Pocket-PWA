// Dev tool: merge solver output (dir of <id>-target.json / <id>-gem.json) into
// tests/unit/solutions.js, keeping existing entries a new result doesn't beat.
// Every script is re-run here before it is saved.
// Usage: node scripts/collect-solutions.mjs <dir>
import { readdir, readFile, writeFile } from "node:fs/promises";
import { LEVELS } from "../app/game/levels.js";
import { parseLevel, runScript } from "../app/game/sim.js";

const dir = process.argv[2];
const file = new URL("../tests/unit/solutions.js", import.meta.url);
let existing = {};
try {
  existing = (await import(file.href)).SOLUTIONS;
} catch {
  existing = {};
}
const out = structuredClone(existing);
const ok = (def, mode, script) => {
  if (!script) return false;
  const s = runScript(parseLevel(def), script);
  return mode === "target" ? s.won && s.placements <= def.target : s.won && s.gemTaken;
};
for (const name of await readdir(dir)) {
  const m = name.match(/^(\d+-\d+)-(target|gem)\.json$/);
  if (!m) continue;
  const def = LEVELS.find((l) => l.id === m[1]);
  let result;
  try {
    result = JSON.parse((await readFile(`${dir}/${name}`, "utf8")).split("\n")[0]);
  } catch {
    continue;
  }
  if (!def || !ok(def, m[2], result.script)) continue;
  out[m[1]] ??= {};
  const current = out[m[1]][m[2]];
  if (!ok(def, m[2], current) || result.script.length < current.length) out[m[1]][m[2]] = result.script;
}
const ids = LEVELS.map((l) => l.id).filter((id) => out[id]);
const body = ids
  .map((id) => `  "${id}": {\n${["target", "gem"].filter((k) => out[id][k]).map((k) => `    ${k}: "${out[id][k]}",`).join("\n")}\n  },`)
  .join("\n");
await writeFile(file, `// Replays that solve each level (input scripts; see parseScript in app/game/sim.js).
// "target" finishes within the placement goal; "gem" collects the gem and finishes.
// Found with scripts/solve.mjs and checked by tests/unit/game.test.js.
export const SOLUTIONS = {
${body}
};
`);
const missing = LEVELS.flatMap((l) => ["target", "gem"].filter((k) => !out[l.id]?.[k]).map((k) => `${l.id} ${k}`));
console.log(`saved ${ids.length} levels; missing: ${missing.join(", ") || "none"}`);
