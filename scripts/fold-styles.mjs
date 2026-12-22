// Fold's balancing tool: can every build style win? The design names four
// (Architect, Minimalist, Industrialist, Adaptive Engineer). The generator's
// ghost plays the Adaptive Engineer and sets each run's goals from what it
// delivered, so that style always has a winning line. This tool makes the
// same seeded runs, plays each of them again as every style, with its own
// dice, and reports how each one fares: wins, goals met, Insight, and what
// it built. Then it flags what looks out of line.
//
//   node scripts/fold-styles.mjs              summary on the console
//   node scripts/fold-styles.mjs --write      ...and docs/FOLD_BALANCE.md
//   node scripts/fold-styles.mjs --seeds 400  how many runs (default 200)
//   node scripts/fold-styles.mjs --style architect --verbose
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { generate, playPlan, STYLES, seedCode, SEED_LIMIT, OVERTIME_RESERVE, GROWTH_RESERVE } from "../app/fold/gen.js";
import { depthOf, OVERTIME_COST, OVERTIME_STEP, DEEPEN_COST, DEEPEN_STEP, DEEPEN_MAX, STUDY_COST } from "../app/fold/sim.js";
import { UPGRADES, KINDS, SLOTS, TOPOLOGY, TOPOLOGY_IDS } from "../app/fold/content.js";

const args = process.argv.slice(2);
const arg = (name, d) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : d;
};
const N = Number(arg("--seeds", 200));
const only = arg("--style", null);
const verbose = args.includes("--verbose");
// The viable line: a style should win at least this share of runs.
const VIABLE = 0.6;

const seeds = Array.from({ length: N }, (_, i) => (i * 2654435761 + 12345) % SEED_LIMIT);
const median = (list) => {
  const a = [...list].sort((x, y) => x - y);
  return a.length ? a[a.length >> 1] : 0;
};
const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
const pct = (x) => `${Math.round(x * 100)}%`;
const f1 = (x) => x.toFixed(1);

export function playAll({ overtime = false, growth = false, plans = seeds.map((seed) => ({ seed, ...generate(seed) })) } = {}) {
  const styles = Object.keys(STYLES).filter((s) => !only || s === only);
  const out = {};
  for (const style of styles) {
    const runs = plans.map(({ seed, plan }) => {
      const { state, turns } = playPlan(plan, style, seed ^ 0x5bd1e995, { overtime, growth });
      const acts = turns.flatMap((t) => t.actions);
      const count = (verb, test = () => true) => acts.filter((a) => a[0] === verb && test(a)).length;
      const goals = turns.flatMap((t, i) => plan.turns[i].goals.map((g, k) => ({ g, met: t.met[k], grand: plan.turns[i].grand })));
      const lostOn = state.phase === "lost" ? turns.at(-1) : null;
      return {
        seed, length: plan.turns.length, phase: state.phase, turn: turns.length,
        lostOnGrand: Boolean(lostOn && plan.turns[lostOn.turn - 1].grand),
        must: goals.filter((x) => x.g.must).length, mustMet: goals.filter((x) => x.g.must && x.met).length,
        optional: goals.filter((x) => !x.g.must).length, optionalMet: goals.filter((x) => !x.g.must && x.met).length,
        insight: state.insight, slots: state.slots,
        parts: Object.values(state.nodes).filter((n) => n.kind === "fold" || KINDS[n.kind]?.slot).length,
        folds: count("fold"), nested: state.inventions.filter((inv) => depthOf(state, inv) >= 2).length,
        expands: count("expand"), upgrades: Object.fromEntries(Object.keys(UPGRADES).map((u) => [u, count("upgrade", (a) => a[3] === u)])),
        catalysts: count("build", (a) => a[2] === "catalyst"),
        overtimes: count("overtime"), deepens: count("deepen"),
        shapes: Object.fromEntries(TOPOLOGY_IDS.map((key) => [key, turns.some((t) => t.shapes[key] > 0) ? 1 : 0])),
        shapeTurns: Object.fromEntries(TOPOLOGY_IDS.map((key) => [key, turns.filter((t) => t.shapes[key] > 0).length])),
        shielded: turns.reduce((n, t) => n + (t.shielded || 0), 0),
        cores: turns.reduce((n, t, i) => n + (plan.turns[i].goals.some((g) => g.res === "core") ? 1 : 0), 0),
        coresMet: goals.filter((x) => x.g.res === "core" && x.met).length,
        coreGoals: goals.filter((x) => x.g.res === "core").length,
      };
    });
    out[style] = runs;
    if (verbose) {
      for (const r of runs) console.log(style, seedCode(r.seed), r.phase, `turn ${r.turn}/${r.length}`, `must ${r.mustMet}/${r.must}`, `◆${r.insight}`);
    }
  }
  return { plans, out };
}

export function summarize(out) {
  return Object.entries(out).map(([style, runs]) => {
    const won = runs.filter((r) => r.phase === "won");
    const lost = runs.filter((r) => r.phase === "lost");
    const ups = Object.keys(UPGRADES).map((u) => [u, mean(runs.map((r) => r.upgrades[u]))]);
    return {
      style, name: STYLES[style].name, runs: runs.length, win: won.length / runs.length,
      lostOnGrand: lost.filter((r) => r.lostOnGrand).length, lostBefore: lost.filter((r) => !r.lostOnGrand).length,
      lostTurn: median(lost.map((r) => r.turn / r.length)),
      must: mean(runs.map((r) => r.mustMet / Math.max(1, r.must))),
      optional: mean(runs.map((r) => r.optionalMet / Math.max(1, r.optional))),
      core: mean(runs.map((r) => r.coresMet / Math.max(1, r.coreGoals))),
      insight: median(won.map((r) => r.insight)), insightAll: median(runs.map((r) => r.insight)),
      parts: mean(runs.map((r) => r.parts)), slots: mean(runs.map((r) => r.slots)),
      folds: mean(runs.map((r) => r.folds)), nested: mean(runs.map((r) => r.nested > 0 ? 1 : 0)),
      expands: mean(runs.map((r) => r.expands)), catalysts: mean(runs.map((r) => r.catalysts)), ups,
      overtimes: mean(runs.map((r) => r.overtimes)), overtimeRuns: mean(runs.map((r) => (r.overtimes > 0 ? 1 : 0))),
      deepens: mean(runs.map((r) => r.deepens)), deepenRuns: mean(runs.map((r) => (r.deepens > 0 ? 1 : 0))),
      shapes: TOPOLOGY_IDS.map((key) => [key, mean(runs.map((r) => r.shapes[key])), mean(runs.map((r) => r.shapeTurns[key]))]),
      shielded: mean(runs.map((r) => r.shielded)), savedBy: runs.filter((r) => r.shielded > 0).length,
    };
  });
}

export function flags(rows) {
  const out = [];
  for (const r of rows) {
    if (r.win < VIABLE) out.push(`**${r.name}** wins ${pct(r.win)} of runs, under the ${pct(VIABLE)} line (${r.lostOnGrand} lost on the Grand Work, ${r.lostBefore} before it).`);
    if (r.insight > 40) out.push(`**${r.name}** ends a won run with ◆${r.insight} at the median: Insight piles up.`);
  }
  const used = (key) => rows.some((r) => (key === "catalyst" ? r.catalysts : r.ups.find(([u]) => u === key)[1]) >= 0.2);
  for (const key of ["catalyst", ...Object.keys(UPGRADES)]) {
    if (!used(key)) out.push(`No style uses ${key === "catalyst" ? "the Catalyst" : `${UPGRADES[key].name} links`} much (under once in five runs): it is there for players, not for any line the bots know.`);
  }
  const spread = Math.max(...rows.map((r) => r.win)) - Math.min(...rows.map((r) => r.win));
  if (rows.length > 1 && spread > 0.3) out.push(`The styles' win rates spread by ${pct(spread)}: one way of building is much the strongest.`);
  return out;
}

function report(rows, fl, ms, ot, gr) {
  const lines = [];
  const P = (s = "") => lines.push(s);
  P("# Fold balance report");
  P();
  P("Generated by `node scripts/fold-styles.mjs --write`. Do not edit by hand: rerun it after changing Fold's rules, costs or generator, and read the flags at the end.");
  P();
  P(`The generator makes ${N} seeded runs. Its ghost plays each one as the Adaptive Engineer while the run is made, and every goal is set from what that play delivered, so the Adaptive Engineer always has a winning line. Then every style plays each run again from the start, with its own dice, against those goals. A style is viable if it wins at least ${pct(VIABLE)} of runs.`);
  P();
  P("The styles, as the bots play them:");
  P();
  for (const [id, s] of Object.entries(STYLES)) P(`- **${s.name}** (\`${id}\`): ${s.text}`);
  P();
  P("## Results");
  P();
  P("| Style | Won | Lost on the Grand Work | Lost before | Must-goals met | Optional met | Core goals met | ◆ left (won runs) |");
  P("|---|---|---|---|---|---|---|---|");
  for (const r of rows) P(`| ${r.name} | ${pct(r.win)} | ${r.lostOnGrand} | ${r.lostBefore} | ${pct(r.must)} | ${pct(r.optional)} | ${pct(r.core)} | ${r.insight} |`);
  P();
  P("## What each style built, per run");
  P();
  P(`| Style | Parts at the end | Slots | Expands | Folds | Folded a fold | Catalysts | ${Object.values(UPGRADES).map((u) => u.name).join(" | ")} |`);
  P(`|---|---|---|---|---|---|---|${Object.keys(UPGRADES).map(() => "---").join("|")}|`);
  for (const r of rows) {
    P(`| ${r.name} | ${f1(r.parts)} | ${f1(r.slots)} | ${f1(r.expands)} | ${f1(r.folds)} | ${pct(r.nested)} | ${f1(r.catalysts)} | ${r.ups.map(([, n]) => f1(n)).join(" | ")} |`);
  }
  P();
  P(`Slots start at ${SLOTS}. Upgrade costs: ${Object.values(UPGRADES).map((u) => `${u.name} ◆${u.cost}`).join(", ")}; Catalyst ◆${KINDS.catalyst.cost}, Synchronizer ◆${KINDS.synchronizer.cost}.`);
  P();
  P("## Topology");
  P();
  P("How often each style's network has each shape: in how many runs at all, and on how many turns of a run on average. The bots make Triads, Circuits and the Nexus with a free link (or a Two-way upgrade) when it costs them nothing; Redundancy comes of feeding a terminal from two sources. A shielded goal is a must-goal missed at a Redundant terminal, which cost no Stability.");
  P();
  P(`| Style | ${TOPOLOGY_IDS.map((k) => TOPOLOGY[k].name).join(" | ")} | Shielded goals a run |`);
  P(`|---|${TOPOLOGY_IDS.map(() => "---").join("|")}|---|`);
  for (const r of rows) P(`| ${r.name} | ${r.shapes.map(([, runs, turns]) => `${pct(runs)} (${f1(turns)} turns)`).join(" | ")} | ${r.shielded.toFixed(2)} |`);
  P();
  P("## With Overtime");
  P();
  P(`Overtime buys a second change in a turn, once a turn, for ◆${OVERTIME_COST} the first time in a run and ◆${OVERTIME_STEP} more each time after. The goals were set by one change a turn, so the results above, without it, are what keeps a style viable. Here every style plays the same runs again and buys Overtime whenever it has made its change, would still have ◆${OVERTIME_RESERVE} after paying, and has a second change to make.`);
  P();
  P("| Style | Won | Change | Bought Overtime in | Overtimes a run | Must-goals met | ◆ left (won runs) |");
  P("|---|---|---|---|---|---|---|");
  for (const r of ot) {
    const base = rows.find((x) => x.style === r.style);
    const d = Math.round((r.win - base.win) * 100);
    P(`| ${r.name} | ${pct(r.win)} | ${d >= 0 ? "+" : ""}${d} points | ${pct(r.overtimeRuns)} of runs | ${f1(r.overtimes)} | ${pct(r.must)} | ${r.insight} |`);
  }
  P();
  P("## With Deepen");
  P();
  P(`Deepen makes a source give one more every turn for the rest of the run, as the turn's change, for ◆${DEEPEN_COST} the first time and ◆${DEEPEN_STEP} more each time after (at most ${DEEPEN_MAX} a source). Here every style plays the same runs again and Deepens the source that would deliver most more whenever it has no change to make and would still have ◆${GROWTH_RESERVE} after paying. Study (an unlock early, ◆${STUDY_COST} a turn) is for players; no bot uses it.`);
  P();
  P("| Style | Won | Change | Deepened in | Deepens a run | Must-goals met | ◆ left (won runs) |");
  P("|---|---|---|---|---|---|---|");
  for (const r of gr) {
    const base = rows.find((x) => x.style === r.style);
    const d = Math.round((r.win - base.win) * 100);
    P(`| ${r.name} | ${pct(r.win)} | ${d >= 0 ? "+" : ""}${d} points | ${pct(r.deepenRuns)} of runs | ${f1(r.deepens)} | ${pct(r.must)} | ${r.insight} |`);
  }
  P();
  P("## Flags");
  P();
  if (!fl.length) P("None.");
  for (const f of fl) P(`- ${f}`);
  P();
  P(`The runs took ${(ms / 1000).toFixed(1)} s.`);
  return `${lines.join("\n")}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const t0 = Date.now();
  const { out, plans } = playAll();
  const rows = summarize(out);
  const fl = flags(rows);
  const ot = summarize(playAll({ overtime: true, plans }).out);
  for (const r of ot) console.log(`${r.name.padEnd(18)} OVERTIME won ${pct(r.win)} bought in ${pct(r.overtimeRuns)} x${f1(r.overtimes)} must ${pct(r.must)} ◆${r.insight}`);
  const gr = summarize(playAll({ growth: true, plans }).out);
  for (const r of gr) console.log(`${r.name.padEnd(18)} DEEPEN won ${pct(r.win)} in ${pct(r.deepenRuns)} x${f1(r.deepens)} must ${pct(r.must)} ◆${r.insight}`);
  for (const r of rows) {
    console.log(`${r.name.padEnd(18)} won ${pct(r.win).padStart(4)}  grand-lost ${String(r.lostOnGrand).padStart(3)}  early-lost ${String(r.lostBefore).padStart(3)}  must ${pct(r.must)}  opt ${pct(r.optional)}  core ${pct(r.core)}  ◆${r.insight}  parts ${f1(r.parts)} slots ${f1(r.slots)} folds ${f1(r.folds)} nested ${pct(r.nested)} cat ${f1(r.catalysts)} ups ${r.ups.map(([u, n]) => `${u}:${f1(n)}`).join(" ")}`);
  }
  for (const f of fl) console.log("FLAG", f.replace(/\*\*/g, ""));
  if (args.includes("--write")) {
    const path = fileURLToPath(new URL("../docs/FOLD_BALANCE.md", import.meta.url));
    writeFileSync(path, report(rows, fl, Date.now() - t0, ot, gr));
    console.log(`Wrote ${path}`);
  }
}
