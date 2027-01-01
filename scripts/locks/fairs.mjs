// Works out the fair number of every lock, and writes app/locks/fair.js. A lock with its pins in
// another order is as hard, so each shape is done once. About a minute and a half on four cores.
//   node scripts/locks/fairs.mjs
import { writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { fileURLToPath } from "node:url";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { LOCKS, isGood, lockOf } from "../../app/locks/rules.js";
import { shapeOf } from "../../app/locks/fair.js";
import { crack, rng } from "./careful.mjs";

const GOES = 400; // at each shape

if (isMainThread) {
  const shapes = [];
  for (let n = 0; n < LOCKS; n++) if (isGood(n) && shapeOf(n) === n) shapes.push(n);
  const many = Math.min(4, cpus().length);
  const done = await Promise.all(Array.from({ length: many }, (_, i) => new Promise((resolve, reject) => {
    const worker = new Worker(fileURLToPath(import.meta.url), { workerData: shapes.filter((_, j) => j % many === i) });
    worker.on("message", resolve);
    worker.on("error", reject);
  })));
  const by = {};
  for (const [n, fair] of done.flat().sort(([a], [b]) => a - b)) (by[Math.max(2, Math.round(fair))] ??= []).push(n.toString(36));
  const path = fileURLToPath(new URL("../../app/locks/fairs.js", import.meta.url));
  writeFileSync(path, `// Made by scripts/locks/fairs.mjs: the shapes of lock with each fair number (fair.js).\nexport const FAIRS = {\n${Object.entries(by).map(([fair, list]) => `  ${fair}: "${list.join(" ")}",\n`).join("")}};\n`);
  console.log(`${shapes.length} shapes:`, Object.entries(by).map(([fair, list]) => `${list.length} of ${fair}`).join(", "));
} else {
  const r = rng(workerData[0] + 1);
  parentPort.postMessage(workerData.map((n) => { let sum = 0; for (let i = 0; i < GOES; i++) sum += crack(lockOf(n), r); return [n, sum / GOES]; }));
}
