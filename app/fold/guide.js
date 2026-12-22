// Fold: the guide. How a turn works, the parts, links, folding (with worked
// examples) and seeded runs. Pure data and one pure function: the examples
// are real networks, run and folded with the real rules when the guide is
// drawn, so what the guide shows is what the game does. A unit test checks
// each example's recipe against what its text says.
import { UNLOCKABLE } from "./content.js";
import { newRun, applyAction, execute, runTurn, foldPlan, fold, depthOf } from "./sim.js";

// The board the examples are drawn on: every kind of source and terminal.
export const GUIDE_FEATURES = [
  { id: "spring", kind: "source", res: "cell", site: "s00", from: 1, name: "Spring" },
  { id: "spark", kind: "source", res: "charge", site: "s01", from: 1, name: "Spark" },
  { id: "quarry", kind: "source", res: "matter", site: "s02", from: 1, name: "Quarry" },
  { id: "forge", kind: "terminal", accepts: ["charge"], site: "s30", from: 1, name: "Forge" },
  { id: "clinic", kind: "terminal", accepts: ["cell"], site: "s31", from: 1, name: "Clinic" },
  { id: "beacon", kind: "terminal", accepts: ["signal"], site: "s32", from: 1, name: "Beacon" },
  { id: "engine", kind: "terminal", accepts: ["core"], site: "s33", from: 1, name: "Engine" },
];

// Worked examples of folding. `setup` builds the network (each action as
// its own change), the turn is run, then `fold` folds those sites (the
// first is where the invention goes). `expect` is the recipe the text
// promises; `then` is what to change after the fold, if anything.
export const EXAMPLES = {
  chain: {
    title: "A chain: Binder, then Tuner",
    supply: { spark: 1, quarry: 1 },
    setup: [["build", "s11", "binder"], ["build", "s21", "tuner"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s21"], ["link", "s21", "s32"]],
    fold: ["s21", "s11"],
    expect: "Charge + Matter → Signal",
    before: "The Binder takes a Charge and a Matter and makes a Cell; the Tuner turns that Cell into a Signal. The Signal reaches the Beacon in beat 3.",
    after: "Folded, the Cell between them is gone: the Signal Loom takes a Charge and a Matter and makes a Signal in one beat, so it reaches the Beacon in beat 2. The links from the Spark and the Quarry moved to it.",
  },
  partial: {
    title: "Only the work that joined",
    supply: { spark: 2, quarry: 2 },
    setup: [["build", "s11", "binder"], ["build", "s21", "tuner"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s21"], ["link", "s11", "s31"], ["link", "s21", "s32"]],
    fold: ["s21", "s11"],
    expect: "Charge + Matter → Signal",
    before: "The Binder works twice. Its first Cell goes to the Tuner and becomes a Signal; its second goes straight to the Clinic.",
    after: "The second Cell never met the Tuner, so it isn't in the recipe: the invention makes only Signals. Its link to the Clinic is still there, but a Signal sent to the Clinic is lost. Take that link away, or keep a Binder for the Clinic.",
  },
  branch: {
    title: "Two outputs",
    supply: { spring: 1, spark: 1 },
    setup: [["build", "s10", "splitter"], ["build", "s11", "binder"], ["build", "s21", "tuner"], ["link", "s00", "s10"], ["link", "s10", "s30"], ["filter", "s10", "s30", "charge"],
      ["link", "s10", "s11"], ["filter", "s10", "s11", "matter"], ["link", "s01", "s11"], ["link", "s11", "s21"], ["link", "s21", "s32"]],
    fold: ["s11", "s10", "s21"],
    expect: "Charge + Cell → Charge + Signal",
    before: "The Separator splits the Spring's Cell. Its Charge goes to the Forge; its Matter goes on to a Binder, which takes a Charge from the Spark, and a Tuner makes that Cell a Signal. Three parts in a row take three beats: the Signal is made in beat 3, too late to reach the Beacon.",
    after: "The recipe counts what came in from outside (the Spring's Cell and the Spark's Charge) and everything made that wasn't used inside (the Separator's Charge and the Tuner's Signal), whatever kind it is. The invention makes both at once and sends them down its links in turn; the filter on the Forge's link moved with it, so Charge goes to the Forge and the Signal to the Beacon, both in beat 2.",
  },
  join: {
    title: "Two inputs that must meet",
    needs: "synchronizer",
    supply: { spring: 2 },
    setup: [["build", "s11", "tuner"], ["build", "s12", "synchronizer"], ["link", "s00", "s11"], ["link", "s00", "s12"], ["link", "s11", "s12"],
      ["upgrade", "s11", "s12", "instant"], ["link", "s12", "s33"], ["upgrade", "s12", "s33", "insulated"]],
    fold: ["s12", "s11"],
    expect: "2 Cell → Core",
    before: "A Synchronizer needs a Cell and a Signal in the same beat. One Cell goes straight to it; the other goes through a Tuner, and the Instant link brings the Signal across in the same beat. The Core crosses the Insulated link to the Engine.",
    after: "Folded, the recipe is two Cells for a Core: the Signal was made and used inside. The Spring's two links became one Reinforced link, so both Cells arrive together. And an invention waits for everything it takes, even one folded from a Synchronizer: Cells that arrive a beat apart are no longer lost.",
  },
  nested: {
    title: "A fold inside a fold",
    needs: "synchronizer",
    supply: { spark: 2, quarry: 2 },
    first: { setup: [["build", "s11", "binder"], ["build", "s21", "tuner"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s21"], ["link", "s21", "s32"]], fold: ["s11", "s21"] },
    setup: [["unlink", "s11", "s32"], ["build", "s12", "binder"], ["build", "s22", "synchronizer"], ["link", "s01", "s12"], ["link", "s02", "s12"],
      ["link", "s11", "s22"], ["link", "s12", "s22"], ["link", "s22", "s33"], ["upgrade", "s22", "s33", "insulated"]],
    fold: ["s22", "s11", "s12"],
    expect: "2 Charge + 2 Matter → Core",
    before: "A Signal Loom (folded from a Binder and a Tuner) and a Binder feed a Synchronizer. Both take one beat, so the Signal and the Cell arrive together.",
    after: "Fold the Loom, the Binder and the Synchronizer, and the Core Crucible holds an invention: it is two folds deep. Its recipe goes all the way back to the sources. Two pairs of links became one each, so both are Reinforced.",
  },
};

// The guide's sections. Text may use **bold**. Blocks: p, h (a subhead),
// list, steps (numbered), table { head, rows }, example (a key of EXAMPLES).
export const GUIDE = [
  {
    id: "turn",
    title: "How a turn works",
    blocks: [
      { p: "Each turn asks for **goals**: resources delivered to terminals within **three beats**. Build and wire the network, check the preview, then run the turn." },
      { h: "A beat, step by step" },
      { steps: [
        "Every source and part sends what it has ready: one token down each of its links, taking its links in turn.",
        "The tokens cross and arrive at the end of the beat. A terminal takes what it accepts; anything else sent to it is lost.",
        "Every part that has all its inputs works once. What it makes is ready to leave next beat.",
      ] },
      { p: "So a Binder fed by the sources works in beat 1, and its Cell reaches a terminal in beat 2. Whatever is still in the network after beat 3 is lost, except what a Reservoir or a Capacitive link keeps. Instant links and Catalysts bend these steps: see Links." },
      { p: "The **preview** is exact: tap Start or a beat to see where every token is, or ▶ to watch it. What you see is what Run turn will do." },
      { h: "What a turn lets you do" },
      { list: [
        "**One change:** build a part, fold, install an invention, or Expand. Undo takes it back until you run the turn.",
        "**One link upgrade**, on top of the change (in seeded runs, once upgrades arrive).",
        "**Overtime:** once you've made the change, buy **one more** change, once a turn. It costs ◆6 the first time in a run, and ◆3 more each time after (◆9, ◆12…).",
        "**Free, as often as you like:** links, Relays, filters, Send first, Reverse, and taking parts down (which gives nothing back).",
        "**Moving** a part costs ◆1 each time, and isn't the change.",
      ] },
      { h: "Moving a part" },
      { p: "Tap a part, then **Move** (◆1), then an empty site. Everything about it goes with it: its links, their upgrades and filters, the order it sends in, what it holds, a Catalyst's Signal, and the work it did last turn, so it can still be folded. Where a part stands changes nothing it does, except which parts are next to a Catalyst. Fixtures can't be moved, and nothing can stand where a fixture will arrive." },
      { h: "Insight and Stability" },
      { p: "Met goals pay **Insight** (◆); parts, folds, installs, Expand and upgrades cost it. Missing a goal marked **must** costs a point of **Stability**, and at none the network fails. Optional goals only pay." },
      { p: "Insight usually piles up faster than one change a turn can spend it, so the change is the tighter limit. A fold is how one change does more: it turns several parts into one, which works faster and frees their slots. **Overtime** is how Insight buys time: dear, and dearer each time, so save it for a turn where a second change matters." },
    ],
  },
  {
    id: "parts",
    title: "Parts",
    blocks: [
      { table: { head: ["Part", "Cost", "Takes → makes", "Notes"], rows: [
        ["Binder", "◆1", "Charge + Matter → Cell", ""],
        ["Tuner", "◆1", "Cell → Signal", ""],
        ["Separator", "◆1", "Cell → Charge + Matter", "Two outputs: filter its links."],
        ["Synchronizer", "◆2", "Cell + Signal → Core", "Both in the same beat. What it can't join is lost at the end of each beat."],
        ["Catalyst", "◆2", "Signal → (kept)", "Keeps the first Signal it gets for good; anything else sent to it is lost. Then the parts next to it work twice a beat, and their links carry two."],
        ["Reservoir", "◆1", "passes one a beat", "Up to 2 tokens left inside at the end of a turn are kept for the next."],
        ["Relay", "free", "passes one a beat", "Not a change, and takes no slot."],
        ["Invention", "◆1 to install", "its recipe", "Works in one beat. See Folding."],
      ] } },
      { list: [
        "A part waits until it has **all** its inputs. What arrives early waits inside (except in a Synchronizer).",
        "A part works **once a beat**, however much is waiting (twice next to a Catalyst that holds a Signal).",
        "Parts take **slots**: six to start. **Expand** adds one for ◆3, then ◆5, then ◆7, up to nine. Relays take none, and folding frees slots.",
        "Each part has **four ports**, for links in and out together.",
      ] },
    ],
  },
  {
    id: "links",
    title: "Links",
    blocks: [
      { list: [
        "To link, tap a part or source, then **Link from here**, then where it goes. A link carries **one token a beat**, one way.",
        "A part with several links out sends down them **in turn**, one each, starting with the first; the numbers on the links show the order. **Send first** moves a link to the front.",
        "A **filter** lets only one resource through. A token that no link will carry waits inside, and is lost at the end of the turn.",
        "**Reverse** turns a link round. Tap a link to filter, reorder, reverse, upgrade or remove it.",
      ] },
      { h: "Upgrades" },
      { p: "In seeded runs, upgrades arrive turn by turn (the turn's text says when). One link a turn, besides your change; a link has one upgrade at a time." },
      { table: { head: ["Upgrade", "Cost", "What it does"], rows: [
        ["Reinforced", "◆2", "Carries two tokens a beat. Drawn as two strands."],
        ["Two-way", "◆1", "Carries a token each way every beat. Only between two parts."],
        ["Insulated", "◆1", "Carries Cores, which no other link will. Drawn with a sheath."],
        ["Capacitive", "◆2", "Up to two tokens still waiting to cross when the turn ends are kept, and cross first next turn."],
        ["Instant", "◆3", "Tokens cross at once, so the part at the far end can work on them in the same beat. Drawn dotted."],
      ] } },
    ],
  },
  {
    id: "folding",
    title: "Folding",
    blocks: [
      { p: "Folding turns parts that worked together into one **invention**. It does the same work in **one beat**, takes **one slot**, and is written in the Journal for good." },
      { h: "How to fold" },
      { steps: [
        "Run a turn with the parts working together.",
        "On the next turn, tap **Fold…** on the turn sheet, then tap the parts. The first you tap is where the invention will sit.",
        "The sheet shows the recipe before you commit. A fold costs ◆1 for each part that works (Relays are free), and it is the turn's change.",
      ] },
      { h: "What can be folded" },
      { list: [
        "Binders, Tuners, Separators, Synchronizers, Relays and inventions. Not Reservoirs or Catalysts.",
        "The parts must be **linked to each other**, and at least two of them must work, not only pass tokens on.",
        "Each must have **worked last turn**, and all of them in **one reaction**.",
      ] },
      { h: "How the recipe is worked out" },
      { p: "A **reaction** is a chain of work from last turn: each piece of work joined to the work that made what it used. The fold keeps exactly one reaction: the first that every part you chose took part in. Then:" },
      { list: [
        "**It takes** everything the reaction took in from outside: from sources, or from parts you didn't choose.",
        "**It makes** everything the reaction made and didn't use itself, wherever that went, of every kind.",
        "What passed **between** the parts is gone: the invention goes straight from what it takes to what it makes.",
        "Work that wasn't joined to the reaction isn't in the recipe, even if the same part did it.",
      ] },
      { p: "Nothing is ever made from nothing: a recipe holds as much Charge and Matter on each side." },
      { example: "chain" },
      { example: "partial" },
      { example: "branch" },
      { example: "join" },
      { example: "nested" },
      { h: "What happens to links" },
      { list: [
        "Links between the folded parts go.",
        "Links from outside move to the invention, with their filters and upgrades.",
        "Two links that become one, the same way round, become **one Reinforced link**, so the invention keeps the flow its parts had (unless the first had another upgrade).",
        "A link that would run back the other way between the same two places, or that would need a fifth port, is dropped. The hint says how many went.",
        "A Two-way link that would end at a source or terminal becomes a plain link.",
      ] },
      { h: "Using an invention" },
      { list: [
        "It works once it has everything it takes. What arrives early waits inside, even in an invention folded from a Synchronizer.",
        "It makes everything at once, and its outputs leave down its links in turn, one per link per beat. Give an invention with two kinds of output a link for each, with filters.",
        "**Install** it again on an empty site for ◆1 (a change). The same parts making the same recipe give the same invention.",
        "An invention folded from an invention is **two folds deep**. Seeded runs sometimes ask for one, for a bonus.",
      ] },
      { h: "When a fold is refused" },
      { table: { head: ["The sheet says", "Why"], rows: [
        ["The … did nothing last turn.", "That part didn't work. Scrub the preview to see why: it may be missing an input."],
        ["These parts never worked together in one reaction.", "They worked, but not on the same tokens. Link them so one feeds the other, run a turn, and try again."],
        ["The parts must be linked to each other.", "Every part must connect, by some path, to the others you chose."],
        ["At least two of them must do work.", "Relays only pass tokens on; choose a second part that works."],
      ] } },
    ],
  },
  {
    id: "runs",
    title: "Seeded runs",
    blocks: [
      { p: "**New run** makes a run of 12 to 20 turns from a six-letter seed. The same seed always makes the same run, so **Play seed** or **Play again** plays it once more." },
      { list: [
        "The turn sheet **forecasts** two turns: the next in full, the one after in outline.",
        "**Events** change a turn: Drought (a source gives nothing), Surge (two more), Rush (a goal by beat 2), Windfall (+◆2), Respite (Stability back) and Lull (nothing must be met, and every goal pays one more).",
        "New sources and terminals arrive as the run goes on, and so do the **Synchronizer**, the **Catalyst** and link **upgrades**. A greyed button says when each comes.",
        "Halfway through, a terminal for **Cores** opens. Cores cross only Insulated links.",
        "Some turns ask you to **fold an invention that holds an invention**, for a bonus.",
        "The last turn is the **Grand Work**: most of what your network can make, all at once.",
      ] },
    ],
  },
];

export const GUIDE_IDS = GUIDE.map((s) => s.id);

// The examples' plan: three turns of the same supply on the guide's board,
// with everything unlocked.
function guidePlan(supply) {
  return {
    kind: "seeded", seed: 0, features: GUIDE_FEATURES,
    unlocks: Object.fromEntries(UNLOCKABLE.map((k) => [k, 1])),
    turns: [1, 2, 3].map((i) => ({ name: `Turn ${i}`, text: "", supply: { ...supply }, goals: [] })),
  };
}

function apply(st, actions) {
  for (const a of actions) {
    st = applyAction(st, a);
    st.acted = false;
    st.upgraded = false;
  }
  return st;
}

// Play an example: the network before the fold (as it ran) and after it.
export function runExample(ex) {
  let st = { ...newRun(guidePlan(ex.supply)), insight: 30, slots: 9 };
  if (ex.first) {
    st = runTurn(apply(st, ex.first.setup)).state;
    st = { ...fold(st, ex.first.fold).state, acted: false };
  }
  const before = apply(st, ex.setup);
  const ran = runTurn(before).state;
  const plan = foldPlan(ran, ex.fold);
  if (!plan.ok) return { ok: false, reason: plan.reason, before, beforeTrace: execute(before) };
  const done = fold(ran, ex.fold);
  const after = apply({ ...done.state, acted: false }, ex.then || []);
  return {
    ok: true, before, after, recipe: plan.recipe, cost: plan.cost, invention: done.invention,
    depth: depthOf(after, done.invention), merged: done.merged, dropped: done.dropped,
    beforeTrace: execute(before), afterTrace: execute(after),
  };
}
