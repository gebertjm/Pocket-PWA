// Fold's tutorial coach (1.27.0): ways through the eight tutorial turns,
// each a list of the steps a person takes on the board, and how to tell
// where on a way a network has got to. Pure: no DOM; main.js draws it.
//
// Every way here wins the tutorial, and the unit tests play each one to
// prove it and its summary. One goal can't be met by any way: on turn 3
// the Spark and the Quarry give two each, enough for the two Signals the
// Beacon must have and nothing over for the Clinic.
import { KINDS, RES, TUTORIAL } from "./content.js";
import { newRun, applyAction, runTurn, siteInfo, nodeName, outsOf } from "./sim.js";

// The first six turns are the same on every way: each is already as short
// as it can be while meeting every goal it can.
const OPENING = [
  {
    note: "A Binder makes a Cell from a Charge and a Matter. Feed it from the Spark and the Quarry, and send it on to the Clinic.",
    steps: [["build", "s11", "binder"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s31"]],
  },
  {
    note: "A Tuner turns a Cell into a Signal. The Binder sends down its links in turn, so send to the Tuner first: otherwise its Cell comes a beat too late.",
    steps: [["build", "s22", "tuner"], ["link", "s11", "s22"], ["first", "s11", "s22"], ["link", "s22", "s33"]],
  },
  {
    note: "Three beats are too few for a Binder and a Tuner to make two Signals. Folded into one part they work in one beat. Take its link to the Clinic away: it makes only Signals now. There's nothing left over for the Clinic this turn, on any way.",
    steps: [["fold", ["s11", "s22"]], ["unlink", "s11", "s31"]],
  },
  {
    note: "A second Binder on the same Spark and Quarry, for the Clinic. A source with two links shares its tokens between them in turn.",
    steps: [["build", "s12", "binder"], ["link", "s01", "s12"], ["link", "s02", "s12"], ["link", "s12", "s31"]],
  },
  {
    note: "The Spark is dry, so Charge comes from splitting the Spring's Cells. Let only Charge through to the Forge, and give the Spring a second link to feed the Clinic.",
    steps: [["build", "s10", "splitter"], ["link", "s00", "s10"], ["link", "s00", "s31"], ["link", "s10", "s30"], ["filter", "s10", "s30", "charge"]],
  },
  {
    note: "Nothing to change: the network already serves all three by beat 2. Run the turn.",
    steps: [],
  },
];

export const ROUTES = [
  {
    id: "lessons",
    name: "The lessons' way",
    text: "What each turn's own text suggests, a step at a time.",
    turns: [
      ...OPENING,
      {
        note: "A Tuner on the Spring's Cell makes the third Signal. The Spring's other links go, and the Spark feeds the Forge straight, in place of the second Binder.",
        steps: [["build", "s21", "tuner"], ["unlink", "s00", "s10"], ["unlink", "s00", "s31"], ["link", "s00", "s21"], ["link", "s21", "s33"],
          ["unlink", "s01", "s12"], ["link", "s01", "s30"]],
      },
      {
        note: "Install the Signal Loom from the Journal for a second Loom, and put every port back to work: five Signals, a Cell and a Charge.",
        steps: [["install", "s13", "i1"], ["unlink", "s01", "s30"], ["link", "s00", "s10"], ["link", "s01", "s12"], ["link", "s01", "s13"],
          ["link", "s02", "s13"], ["link", "s13", "s33"]],
      },
    ],
  },
  {
    id: "looms",
    name: "Two Looms",
    text: "Use the invention again: install a second Signal Loom from the Journal on turn 7.",
    turns: [
      ...OPENING,
      {
        note: "Install the Signal Loom from the Journal. Take the second Binder off the Spark and the Quarry, so their three tokens each go to the two Looms: three Signals.",
        steps: [["install", "s13", "i1"], ["unlink", "s01", "s12"], ["unlink", "s02", "s12"], ["link", "s01", "s13"], ["link", "s02", "s13"], ["link", "s13", "s33"]],
      },
      {
        note: "Two Looms make four Signals. A Tuner on the Spring's third link makes the fifth: its three Cells go one each to the Separator, the Clinic and the Tuner.",
        steps: [["build", "s21", "tuner"], ["link", "s00", "s21"], ["link", "s21", "s33"]],
      },
    ],
  },
  {
    id: "efficient",
    name: "Most efficient",
    text: "Every goal that can be met and the most Insight any way can keep, in as few steps as any way here. Two Tuners finish it.",
    turns: [
      ...OPENING,
      {
        note: "A Tuner fed by the second Binder makes the third Signal: send the Binder's Cell to it first. The Spring's one Cell still gives the Forge its Charge.",
        steps: [["build", "s21", "tuner"], ["link", "s12", "s21"], ["link", "s21", "s33"], ["first", "s12", "s21"]],
      },
      {
        note: "A second Tuner takes two of the Spring's three Cells: link it, put it first, and take the Clinic off the Spring, since the second Binder's other Cell now serves it.",
        steps: [["build", "s20", "tuner"], ["unlink", "s00", "s31"], ["link", "s00", "s20"], ["first", "s00", "s20"], ["link", "s20", "s33"]],
      },
    ],
  },
];
export const ROUTE = Object.fromEntries(ROUTES.map((r) => [r.id, r]));
export const ROUTE_IDS = ROUTES.map((r) => r.id);

// The states along a way: the start of each turn, and after each step.
const cache = new Map();
export function routeStates(route) {
  if (cache.has(route.id)) return cache.get(route.id);
  let st = newRun(TUTORIAL);
  const turns = route.turns.map((t) => {
    const after = [st];
    for (const step of t.steps) after.push((st = applyAction(st, step)));
    const result = runTurn(st);
    st = result.state;
    return { states: after, met: result.met };
  });
  const out = { turns, end: st };
  cache.set(route.id, out);
  return out;
}

// What a way comes to: its steps, the goals it meets, and what's left.
export function routeSummary(route) {
  const { turns, end } = routeStates(route);
  return {
    steps: route.turns.reduce((n, t) => n + t.steps.length, 0),
    met: turns.reduce((n, t) => n + t.met.filter(Boolean).length, 0),
    goals: turns.reduce((n, t) => n + t.met.length, 0),
    insight: end.insight,
    stability: end.stability,
    won: end.phase === "won",
  };
}

// A network as the coach compares it: what stands where, and each part's
// links in the order it sends down them. Insight, Stability and the order
// links were made in don't matter, only what the network does.
export function networkKey(st) {
  const nodes = Object.keys(st.nodes).sort().map((s) => {
    const n = st.nodes[s];
    return `${s}:${n.kind}${n.inv ? `:${n.inv}` : ""}`;
  });
  const senders = [...new Set(st.links.map((l) => l.from))].sort();
  const links = senders.map((s) => `${s}>${outsOf(st, s).map((l) => `${l.to}${l.filter ? `/${l.filter}` : ""}${l.wait ? `@${l.wait}` : ""}${l.up ? `+${l.up}` : ""}`).join(",")}`);
  return `${nodes.join(" ")}|${links.join(" ")}`;
}

// Where a network is on a way, this turn. `start` is the network as the
// turn began (main.js keeps it as the first undo). The answer is one of:
//   { at: "on", turn, step, steps, done }: on the way, `step` steps in;
//   { at: "astray", turn }: the turn began on the way, but this isn't;
//   { at: "off", turn }: the turn began somewhere the way never went;
//   { at: "over" }: the tutorial is over, or this isn't the tutorial.
export function whereOnRoute(route, st, start = st) {
  if (!st || st.plan?.kind !== "tutorial" || st.phase !== "play") return { at: "over" };
  const turn = st.turn;
  const t = routeStates(route).turns[turn - 1];
  if (!t) return { at: "over" };
  const key = networkKey(st);
  for (let k = t.states.length - 1; k >= 0; k--) {
    if (networkKey(t.states[k]) === key) {
      const steps = route.turns[turn - 1].steps.length;
      return { at: "on", turn, step: k, steps, done: k === steps };
    }
  }
  return { at: networkKey(start) === networkKey(t.states[0]) ? "astray" : "off", turn };
}

// The ways a network at the start of its turn is on, for a person who has
// strayed from one but walked another.
export function routesAt(st) {
  if (!st || st.plan?.kind !== "tutorial" || st.phase !== "play") return [];
  return ROUTES.filter((r) => networkKey(routeStates(r).turns[st.turn - 1]?.states[0] || { nodes: {}, links: [] }) === networkKey(st)).map((r) => r.id);
}

// A step in words, for the network it's taken on. Where two parts share a
// name, the one built this turn is "the new" one (`start` is the network
// as the turn began).
const theName = (st, site, start) => {
  const i = siteInfo(st, site);
  if (i.feature) return `the ${i.feature.name}`;
  if (!i.node) return "the site";
  const name = nodeName(st, i.node);
  const twins = Object.values(st.nodes).filter((n) => nodeName(st, n) === name).length > 1;
  return twins ? `the ${start && !start.nodes[site] ? "new" : "first"} ${name}` : `the ${name}`;
};
export function stepText(step, st, start) {
  return stepWords(step, st, (s) => theName(st, s, start));
}
function stepWords(step, st, theName) {
  const [verb, a, b, c] = step;
  switch (verb) {
    case "build": return `Build a ${KINDS[b].name} on the marked site.`;
    case "install": return `Install the ${st.inventions.find((i) => i.id === b)?.name || "invention"} from the Journal on the marked site.`;
    case "link": return `Link ${theName(a)} to ${theName(b)}.`;
    case "unlink": return `Take away the link from ${theName(a)} to ${theName(b)}.`;
    case "first": return `Make ${theName(a)} send to ${theName(b)} first.`;
    case "filter": return `Let only ${RES[c].name} through the link from ${theName(a)} to ${theName(b)}.`;
    case "fold": return `Fold ${a.map((s) => theName(s)).join(" and ")} into one invention.`;
    default: return "";
  }
}
