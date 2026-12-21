// Fold on this device: the run under way, and the Journal of everything ever
// invented, which outlasts runs. Included in the backup file.
import { cleanRun } from "./sim.js";
import { RES, RES_IDS } from "./content.js";

export const FOLD_KEY = "pocket-fold-v1";
const PART_KINDS = new Set(["binder", "tuner", "splitter", "relay", "fold"]);

const empty = () => ({ run: null, journal: [], runs: 0, wins: 0 });

function cleanAmounts(m) {
  return Object.fromEntries(RES_IDS.filter((r) => Number.isInteger(m?.[r]) && m[r] > 0 && m[r] < 100).map((r) => [r, m[r]]));
}

// A Journal entry: { key, name, in, out, parts: [{ kind, sub? }], links, run, turn },
// where `sub` is the key of the entry a folded part came from.
function cleanEntry(e) {
  if (!e || typeof e.key !== "string" || typeof e.name !== "string" || !Array.isArray(e.parts)) return null;
  const entry = {
    key: e.key.slice(0, 400),
    name: e.name.slice(0, 40),
    in: cleanAmounts(e.in),
    out: cleanAmounts(e.out),
    parts: e.parts.filter((p) => p && PART_KINDS.has(p.kind))
      .map((p) => (p.kind === "fold" && typeof p.sub === "string" ? { kind: "fold", sub: p.sub.slice(0, 400) } : { kind: p.kind })),
    links: Array.isArray(e.links) ? e.links.filter((l) => Array.isArray(l) && l.length === 2 && l.every(Number.isInteger)) : [],
    run: Number.isInteger(e.run) && e.run > 0 ? e.run : 1,
    turn: Number.isInteger(e.turn) && e.turn > 0 ? e.turn : 1,
  };
  return Object.keys(entry.in).length && Object.keys(entry.out).length ? entry : null;
}

export function sanitizeFold(raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  const out = empty();
  out.run = cleanRun(input.run);
  const seen = new Set();
  for (const e of Array.isArray(input.journal) ? input.journal : []) {
    const entry = cleanEntry(e);
    if (entry && !seen.has(entry.key)) {
      seen.add(entry.key);
      out.journal.push(entry);
    }
  }
  out.runs = Number.isInteger(input.runs) && input.runs >= 0 ? input.runs : 0;
  out.wins = Number.isInteger(input.wins) && input.wins >= 0 ? Math.min(input.wins, out.runs) : 0;
  return out;
}

export function loadFold() {
  try {
    return sanitizeFold(JSON.parse(localStorage.getItem(FOLD_KEY)));
  } catch {
    return empty();
  }
}

export function saveFold(data) {
  const clean = sanitizeFold(data);
  try {
    localStorage.setItem(FOLD_KEY, JSON.stringify(clean));
  } catch {
    // Storage full or blocked: the run lasts until the page closes.
  }
  return clean;
}

export function clearFold() {
  try {
    localStorage.removeItem(FOLD_KEY);
  } catch {
    // Nothing to clear.
  }
}

// What an invention is, independent of the run it was made in: its recipe
// and its parts, with folded parts described the same way, all the way down.
export function inventionKey(run, inv) {
  const part = (p) => (p.kind === "fold" ? `[${inventionKey(run, run.inventions.find((i) => i.id === p.inv) || { in: {}, out: {}, parts: [] })}]` : p.kind);
  const side = (m) => RES_IDS.filter((r) => m[r]).map((r) => `${m[r]}${r}`).join("+");
  return `${side(inv.in)}>${side(inv.out)}:${inv.parts.map(part).join(",")}`;
}

// Write an invention into the Journal the first time it is made. Returns the
// Journal and whether this was a new discovery.
export function recordDiscovery(journal, run, inv, runNo) {
  const key = inventionKey(run, inv);
  if (journal.some((e) => e.key === key)) return { journal, isNew: false };
  const entry = {
    key,
    name: inv.name,
    in: inv.in,
    out: inv.out,
    parts: inv.parts.map((p) => {
      if (p.kind !== "fold") return { kind: p.kind };
      const sub = run.inventions.find((i) => i.id === p.inv);
      return sub ? { kind: "fold", sub: inventionKey(run, sub) } : { kind: "fold" };
    }),
    links: inv.links,
    run: runNo,
    turn: inv.turn,
  };
  return { journal: [...journal, entry], isNew: true };
}

export const resName = (r) => RES[r]?.name || r;
