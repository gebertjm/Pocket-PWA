// Measures The Palimpsest's drafting with bots and, with --write, rewrites
// docs/palimpsest/BALANCE.md. Rerun after changing a rule or a plate.
// Run: npm run balance:palimpsest   (about a minute, on four cores)
import { writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { Worker, isMainThread, parentPort } from "node:worker_threads";
import { ANNEXE, BELOW, CONTENT, DEEP, FAIR } from "../app/palimpsest/content/index.js";
import * as bots from "./palimpsest-bots.mjs";
import * as fair from "./palimpsest-bots-fair.mjs";
import * as both from "./palimpsest-bots-two.mjs";

// Each line of a table is measured by itself, so they are shared out. A worker
// takes one at a time, and the order they finish in changes nothing.
if (!isMainThread) {
  parentPort.on("message", ({ ground, rules, job, args }) => {
    const content = { ...CONTENT.grounds[ground], rules };
    if (job === "two") return parentPort.postMessage(both.playMany(content, ...args));
    if (job === "settle") return parentPort.postMessage(fair.settleMany(content, ...args));
    if (job === "design") {
      // Houses that please everybody, thought of first and then built.
      const [ask, tries] = args;
      const plan = fair.design(content, ask);
      if (!plan) return parentPort.postMessage({ plan });
      const runs = Array.from({ length: tries }, (_, i) => fair.follow(content, plan, i + 1));
      return parentPort.postMessage({ plan, won: runs.filter((r) => r.won).length / tries, left: runs.reduce((n, r) => n + r.run.coherence, 0) / tries });
    }
    const maker = job === "carry" ? both : bots;
    if (job === "play") return parentPort.postMessage(bots.playMany(content, ...args));
    const [count, want, from] = args;
    const runs = Array.from({ length: count }, (_, i) => maker.build(content, i + 1, want, from)).filter((r) => r.won);
    parentPort.postMessage({ won: runs.length / count, left: runs.reduce((n, r) => n + r.run.coherence, 0) / Math.max(1, runs.length) });
  });
} else await report();

async function report() {
  const queue = [];
  const workers = Array.from({ length: Math.max(1, availableParallelism() - 1) }, () => new Worker(new URL(import.meta.url)));
  const idle = [...workers];
  const under = new Map(); // what each worker is doing
  const next = () => {
    while (idle.length && queue.length) {
      const [worker, job] = [idle.pop(), queue.shift()];
      under.set(worker, job);
      worker.postMessage(job.message);
    }
  };
  for (const worker of workers) {
    worker.on("message", (result) => { under.get(worker).done(result); idle.push(worker); next(); });
    worker.on("error", (problem) => { throw problem; });
  }
  const ask = (content, job, ...args) => new Promise((done) => { queue.push({ message: { ground: content.id, rules: content.rules, job, args }, done }); next(); });
  const playMany = (content, ...args) => ask(content, "play", ...args);
  const build = (content, ...args) => ask(content, "build", ...args);
  const settle = (rows) => Promise.all(rows.map(async ([name, r]) => [name, await r]));

  const COUNT = Number(process.argv.find((a) => /^\d+$/.test(a)) || 200);
  const pct = (v) => `${Math.round(v * 100)}%`;
  const one = (v) => v.toFixed(1);
  const withRules = (rules) => ({ ...CONTENT, rules: { ...CONTENT.rules, ...rules } });
  const error = (p) => Math.round(196 * Math.sqrt((p * (1 - p)) / COUNT));

  const row = (name, r) => `| ${name} | ${pct(r.won)} | ${pct(r.stuck)} | ${one(r.laid)} | ${one(r.choices)} | ${one(r.left)} |`;
  const HEAD = "| | Goal met | Stuck | Rooms laid | Choices each lay | Coherence left |\n|---|---|---|---|---|---|";
  const table = async (rows) => [HEAD, ...(await settle(rows)).map(([name, r]) => row(name, r))].join("\n");

  const base = [
    ["Careless, for the Standing Door", playMany(CONTENT, COUNT, "careless", "door")],
    ["Skilled, for the Standing Door", playMany(CONTENT, COUNT, "skilled", "door")],
    ["Careless, for the Laboratory", playMany(CONTENT, COUNT, "careless", "lab")],
    ["**Skilled, for the Laboratory**", playMany(CONTENT, COUNT, "skilled", "lab")],
  ];
  const first = [
    ["Starting the dynamo", playMany(CONTENT, COUNT, "skilled", "start")],
    ["Powering the Laboratory, dynamo not yet started", base[3][1]],
    ["Powering the Laboratory, once it starts by itself", playMany(CONTENT, COUNT, "skilled", "lab", { from: { solved: ["dynamo"] } })],
  ];
  const start = [16, 18, 20, 22, 24].map((coherence) => [`Start with ${coherence}`, playMany(withRules({ coherence }), COUNT, "skilled", "lab")]);
  const misfit = [0, 1, 2].map((n) => [`A misfit costs ${n}`, playMany(withRules({ misfit: n }), COUNT, "skilled", "lab")]);
  const know = [
    ["Knows plate numbers, 1 slip", playMany(CONTENT, COUNT, "skilled", "lab", { numbers: true })],
    ["Knows plate numbers, 2 slips", playMany(withRules({ slips: 2 }), COUNT, "skilled", "lab", { numbers: true })],
  ];
  const tool = (id, how) => playMany(CONTENT, COUNT, "skilled", "lab", { from: { tools: [id], tool: id }, ...how });
  const tools = [
    ["No tool", base[3][1]],
    ["The Paperweight", tool("paperweight")],
    ["The Chisel", tool("chisel")],
    ["The Stamp", tool("stamp")],
    ["The Card Index", tool("index")],
    ["The Paperweight and the Stamp", tool("paperweight", { from: { tools: ["paperweight", "stamp"], tool: "paperweight", second: "stamp" } })],
    ["The Stamp and the Card Index", tool("stamp", { from: { tools: ["stamp", "index"], tool: "stamp", second: "index" } })],
    ["The Paperweight, and knows plate numbers", tool("paperweight", { numbers: true })],
  ];
  const held = [
    ["Keeps the Laboratory for next time", playMany(CONTENT, COUNT, "skilled", "lab", { held: "laboratory" })],
    ["Keeps the Dynamo Room for next time", playMany(CONTENT, COUNT, "skilled", "lab", { held: "dynamo" })],
    ["Keeps the Furnace Room for next time", playMany(CONTENT, COUNT, "skilled", "lab", { held: "furnace" })],
  ];

  const sure = await playMany(CONTENT, COUNT, "careless", "lab", { from: { sure: CONTENT.rules.sure } });
  const inkRow = (name, r) => `| ${name} | ${pct(r.ink)} | ${pct(1 - (1 - r.ink) ** 3)} | ${one(r.inks)} |`;
  const lasting = [
    ["Nothing pinned", base[3][1]],
    ["Both gifts (Lodge and Refectory in ink), nothing pinned", playMany(CONTENT, COUNT, "skilled", "lab", { from: { gifts: ["lodge", "refectory"] } })],
    ["Furnace Room and Crossing pinned", playMany(CONTENT, COUNT, "skilled", "lab", { from: { pins: ["furnace", "crossing"] } })],
    ["Furnace Room and Dynamo Room pinned, with both gifts", playMany(CONTENT, COUNT, "skilled", "lab", { from: { pins: ["furnace", "dynamo"], gifts: ["lodge", "refectory"] } })],
  ];

  // Spoilers: the true places round the last room, with the way there.
  const LAST = ["passage-south", "crossing", "refectory", "passage-north", "laboratory", "records", "darkroom"];
  const lastRow = async (name, from) => { const r = await build(CONTENT, COUNT, LAST, from); return `| ${name} | ${pct(r.won)} | ${one(r.left)} |`; };

  // The second ground. The skilled bot's sense of a good plan is about the first,
  // so here there is one that wanders and one that knows where rooms stood.
  const pumped = { solved: ["pump"] };
  const wander = await playMany(ANNEXE, COUNT, "careless", "lab", { from: pumped });
  const second = [
    ["The Pump Room, running, and the Glasshouse beside it", ["pump", "glasshouse"]],
    ["The Fan Room, and the Drying Loft in its air", ["crossing-gate", "crossing-middle", "size", "fan", "loft"]],
    ["The Listening Room, dry and still", ["crossing-gate", "crossing-middle", "passage-annexe", "crossing-end", "listening"]],
    ["Every place round the lost room", ["crossing-gate", "crossing-middle", "passage-annexe", "pump", "glasshouse"]],
  ];
  const secondRow = async ([name, want]) => {
    const [bare, pinned] = await Promise.all([build(ANNEXE, COUNT, want, pumped), build(ANNEXE, COUNT, want, { ...pumped, pins: want.slice(-2) })]);
    return `| ${name} | ${pct(bare.won)} | ${one(bare.left)} | ${pct(pinned.won)} |`;
  };

  // The third: two sheets, and pipes that carry from the older to the newer.
  const FEW = Math.round(COUNT / 2); // these look at two sheets, and take longer
  const later = { gifts: ["lodge", "refectory"], solved: ["entry", "rest", "dynamo", "bells"] };
  const pins = (...ids) => ({ ...later, pins: ids });
  const guessing = [
    ["The newer sheet alone", ask(BELOW, "two", FEW, { from: later, only: "1941" })],
    ["**Both sheets**", ask(BELOW, "two", FEW, { from: later })],
  ];
  const guessRow = ([name, r]) => `| ${name} | ${pct(r.won)} | ${pct(r.needed)} | ${one(r.above)} | ${one(r.below)} | ${one(r.choices)} | ${one(r.left)} |`;
  const knowing = [
    ["Nothing pinned", null, null],
    ["With what the first two stories gave", later, later],
    ["And two rooms pinned on the older sheet", pins("old-passage-south", "old-passage-north"), pins("old-study", "old-passage-north")],
    ["And two on the newer as well", pins("old-passage-south", "old-passage-north", "furnace", "dynamo"), pins("old-study", "old-passage-north", "furnace", "dynamo")],
  ];
  const knowRow = async ([name, a, b]) => {
    const [ready, carried] = await Promise.all([ask(BELOW, "carry", COUNT, "ready", a), ask(BELOW, "carry", COUNT, "carried", b)]);
    return `| ${name} | ${pct(ready.won)} | ${one(ready.left)} | ${pct(carried.won)} | ${one(carried.left)} |`;
  };

  // The fourth: two sheets again, for someone who knows where things stood.
  const story = { gifts: ["lodge", "refectory"], solved: ["entry", "rest", "supper"] };
  const GIVE = [["early-field", "early-parlour"], ["old-crossing-west", "old-kitchen", "old-library"]];
  const fourth = [
    ["The longest errand, half of it", { want: [["early-crossing", "early-shed", "early-instruments", "early-pantry", "early-drafting"], []], help: GIVE }],
    ["The longest errand, all at once", { want: [["early-crossing", "early-shed", "early-instruments", "early-pantry", "early-drafting"], ["old-waiting", "old-passage-south", "old-passage-north", "old-study"]], help: GIVE }],
    ["A fire below, and what is over it", { want: [["early-crossing", "early-field", "early-hearth"], ["old-crossing-middle", "old-crossing-west", "old-library"]], help: GIVE }],
    ["Every place round the lost room", { want: [["early-crossing", "early-field", "early-shed", "early-hearth", "early-instruments", "early-parlour", "early-passage"], []], help: GIVE }],
  ];
  const fourthRow = async ([name, goal]) => { const r = await ask(DEEP, "carry", COUNT, goal, story); return `| ${name} | ${pct(r.won)} | ${one(r.left)} |`; };

  // The last: everybody to be pleased, with no plan and with one.
  const SOME = Math.round(COUNT / 4); // the slowest of all
  const last = [
    ["Lays as it goes", { numbers: false }, FAIR],
    ["And knows plate numbers", {}, FAIR],
    ["The same, if nothing could be rubbed out", {}, { ...FAIR, rules: { ...FAIR.rules, rub: false } }],
  ];
  const settledRow = async ([name, how, content]) => { const r = await ask(content, "settle", SOME, how); return `| ${name} | ${pct(r.won)} | ${one(r.met)} of ${FAIR.wishes.length} | ${one(r.laid)} | ${one(r.rubs)} | ${one(r.left)} |`; };
  const designs = (await Promise.all(Array.from({ length: 120 }, (_, i) => ask(FAIR, "design", i + 1, 40)))).filter((d) => d.plan);
  const different = new Set(designs.map((d) => d.plan.map((r) => `${r.plate}${r.at}`).sort().join())).size;

  const text = `# The Palimpsest: balance report

Generated by \`npm run balance:palimpsest\`; don't edit it by hand. ${COUNT}
expeditions for each line, the same seeds every time.

- **Careless** sees the plan but not what rooms do. **Skilled** looks two lays
  ahead and never sees plates that haven't been drawn. Neither knows plate
  numbers unless it says so.
- **Stuck** means coherence was left but nothing more could be laid.
- Chance alone moves a result near 75% by about ${error(0.75)} points either way. Treat
  smaller differences as none.
- **Bots can't tell whether this is fun.** That is what gate 1 is for.

## The rules as they are

${await table(base)}

## The dynamo

The Dynamo Room has to be started by hand, once; from then on it starts by
itself. The bots know how. It costs them nothing, because a room that was laid
can always be walked to: what the puzzle asks for is knowledge.

${await table(first)}

## Starting coherence

${await table(start)}

## The price of a misfit

${await table(misfit)}

## Knowledge

${await table(know)}

## Tools

One goes with you at a time, or two once the second story is told. The bot cuts only when nothing else is left to it,
so it makes little of the Chisel; a player can cut to save a lay or two.

${await table(tools)}

## Ink by accident

> This section and the next give away a hidden rule.

How often an expedition has a room in ink when the bot isn't looking for it.
"Within three" assumes three separate tries.

| | In one | Within three | Rooms in ink |
|---|---|---|---|
${inkRow("Careless", await base[2][1])}
${inkRow("Skilled, busy with the Laboratory", await base[3][1])}
${inkRow("Careless, sure of a Passage", sure)}

A bot turns plates at random, so the sure Passage helps it little. On screen,
choosing the Passage and tapping Lay is already the true lay.

## What pins and gifts are worth

${await table(lasting)}

## Building the last plan

For someone who has worked out where rooms stood and knows plate numbers.

| | Built | Coherence left |
|---|---|---|
${await lastRow("Nothing pinned", null)}
${await lastRow("Two pinned", { pins: ["laboratory", "records"] })}
${await lastRow("Two pinned, and both gifts", { pins: ["laboratory", "records"], gifts: ["lodge", "refectory"] })}

## The second ground

Somebody who wanders lays ${one(wander.laid)} rooms with ${one(wander.choices)} choices each time, is
stuck ${pct(wander.stuck)} of the time and has a room in ink by accident ${pct(wander.ink)} of the time.
For someone who knows where rooms stood, in a single expedition:

| Building | Done | Coherence left | Done with two pinned |
|---|---|---|---|
${(await Promise.all(second.map(secondRow))).join("\n")}

## The third ground, on two sheets

> This section gives away what the older sheet does for the newer.

The bot wants the Laboratory of 1941 powered, with no dynamo next to it. It
lays on either sheet and knows what pipes do, but not where rooms stood.
"Pipes needed" is how many of its successes would fail with nothing under them.
${FEW} expeditions a line, so chance alone is about ${Math.round(error(0.5) * Math.SQRT2)} points either way.

| | Goal met | Pipes needed | Laid above | Laid below | Choices each lay | Coherence left |
|---|---|---|---|---|---|---|
${(await settle(guessing)).map(guessRow).join("\n")}

For someone who knows where rooms stood on both sheets and their plate numbers.
"The long errand" is the most any puzzle asks for: the same Laboratory, and a
way to get something to it from a room on the older sheet.

| | Laboratory | Coherence left | The long errand | Coherence left |
|---|---|---|---|---|
${(await Promise.all(knowing.map(knowRow))).join("\n")}

Bots can't say whether two sheets are confusing. Only people can.

## The fourth ground

For someone who knows where rooms stood and their plate numbers, with what the
stories so far have given and nothing pinned. Each half of the errand is kept
once it's done, so it needn't be all at once.

| | Done | Coherence left |
|---|---|---|
${(await Promise.all(fourth.map(fourthRow))).join("\n")}

## The last ground

> This section gives away what the last ground is.

The bot tries to please everybody, two lays ahead. ${SOME} expeditions a line, so
chance alone is about ${Math.round(error(0.2) * 2)} points either way.

| | Everybody pleased | Pleased | Rooms laid | Rubbed out | Coherence left |
|---|---|---|---|---|---|
${(await Promise.all(last.map(settledRow))).join("\n")}

With a house in mind it's another matter. Of 120 tries at drawing one up, ${designs.length} came
to a house that pleases everybody and can be paid for, and ${different} of those are
different. Built with what the cabinet brings, 40 times each:
${pct(designs.reduce((n, d) => n + d.won, 0) / designs.length)} were finished, with ${one(designs.reduce((n, d) => n + d.left, 0) / designs.length)} coherence left.

## An idea: hold one plate over to the next expedition

Not in the game. The example expedition suggested it, because the last points
of coherence have little use. Here one plate joins the first tray.

${await table(held)}
`;

  if (process.argv.includes("--write")) writeFileSync(new URL("../docs/palimpsest/BALANCE.md", import.meta.url), text);
  else console.log(text);
  await Promise.all(workers.map((w) => w.terminate()));
}
