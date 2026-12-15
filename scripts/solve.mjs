// Dev tool: search for a replay that solves a level. Not shipped.
// Usage: node scripts/solve.mjs <level-id> [--gem] [--max-placements N] [--nodes N]
import { LEVELS } from "../app/game/levels.js";
import { parseLevel, createState, cloneState, step, TILE, runScript, starsFor } from "../app/game/sim.js";

const args = process.argv.slice(2);
const id = args[0];
const wantGem = args.includes("--gem");
const maxPlace = args.includes("--max-placements") ? Number(args[args.indexOf("--max-placements") + 1]) : Infinity;
const maxNodes = args.includes("--nodes") ? Number(args[args.indexOf("--nodes") + 1]) : 1_500_000;
const def = LEVELS.find((l) => l.id === id);
if (!def) throw new Error(`no level ${id}`);
const level = parseLevel(def);

const K = 4;
const ACTIONS = ["R", "L", "-", "RJ", "LJ", "J", "P", "RP", "LP"].map((keys) => ({
  keys,
  input: { left: keys.includes("L"), right: keys.includes("R"), jump: keys.includes("J"), pocket: keys.includes("P") },
}));

function key(s) {
  const p = s.player;
  const objs = s.objects.map((o) => `${o.kind.slice(0, 2)}${o.x >> 6},${o.y >> 6},${o.vy >> 5}`).sort().join(";");
  const cracked = s.grid.flat().filter((c) => c === "=").length;
  return [p.x >> 6, p.y >> 6, p.vx >> 4, p.vy >> 5, p.onGround ? 1 : 0, p.jumping ? 1 : 0, p.prevJump ? 1 : 0, p.prevPocket ? 1 : 0, p.pocketBuffer,
    p.facing, s.pocket ? s.pocket.kind + (s.pocket.vy >> 4) : "", objs, `${+s.doorsOpen}${+s.tOpen}${+s.dOpen}`, s.gemTaken ? 1 : 0, s.placements, cracked].join("|");
}

function goal(s) {
  const g = wantGem && !s.gemTaken && level.gem ? level.gem : level.exit;
  return { x: g.tx * TILE + TILE / 2, y: g.ty * TILE + TILE / 2 };
}
function h(s) {
  const g = goal(s);
  const p = s.player;
  const dx = Math.abs(p.x + p.w / 2 - g.x);
  const dy = Math.abs(p.y + p.h / 2 - g.y);
  const rest = wantGem && !s.gemTaken && level.gem
    ? Math.abs(level.gem.tx - level.exit.tx) * TILE + Math.abs(level.gem.ty - level.exit.ty) * TILE : 0;
  return (dx + dy + rest) / 26;
}

// Binary heap on f.
const heap = [];
const push = (n) => { heap.push(n); let i = heap.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (heap[j].f <= heap[i].f) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } };
const pop = () => { const top = heap[0]; const last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l].f < heap[m].f) m = l; if (r < heap.length && heap[r].f < heap[m].f) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } } return top; };

const start = createState(level);
const seen = new Set([key(start)]);
push({ s: start, g: 0, f: h(start), path: null });
let nodes = 0;
let found = null;
while (heap.length && nodes < maxNodes) {
  const n = pop();
  nodes++;
  for (const a of ACTIONS) {
    const s = cloneState(n.s, { shareGrid: true });
    for (let i = 0; i < K && !s.won && !s.dead; i++) step(s, a.input);
    if (s.dead || s.placements > maxPlace) continue;
    const path = { keys: a.keys, prev: n.path };
    if (s.won) {
      if (wantGem && !s.gemTaken) continue;
      found = { s, path };
      break;
    }
    const k = key(s);
    if (seen.has(k)) continue;
    seen.add(k);
    const g = n.g + K;
    push({ s, g, f: g + 2.5 * h(s), path });
  }
  if (found) break;
}

if (!found) {
  console.log(`no solution (${nodes} nodes)`);
  process.exit(1);
}
const keys = [];
for (let p = found.path; p; p = p.prev) keys.unshift(p.keys);
const tokens = [];
for (const k of keys) {
  const last = tokens[tokens.length - 1];
  if (last && last.keys === k && !k.includes("P")) last.n += K;
  else tokens.push({ keys: k, n: K });
}
const script = tokens.map((t) => `${t.keys}${t.n}`).join(" ");
const check = runScript(level, script);
console.log(JSON.stringify({ id, script, frames: check.frame, won: check.won, gem: check.gemTaken, placements: check.placements, stars: starsFor(check, def.target), nodes }));
