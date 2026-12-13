// Rules of Stash & Dash, level validity and every level's solution replay.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVELS, WORLDS } from "../../app/game/levels.js";
import {
  parseLevel, createState, step, runScript, parseScript, pocketTarget, placementCell, isLit,
  starsFor, PHYS, TILE, SUB, NO_INPUT,
} from "../../app/game/sim.js";
import { SOLUTIONS } from "./solutions.js";

const make = (map, extra = {}) => createState(parseLevel({ id: "test", target: 0, map, ...extra }));
const run = (s, script) => {
  for (const input of parseScript(script)) step(s, input);
  return s;
};
const press = (keys) => ({ left: keys.includes("L"), right: keys.includes("R"), jump: keys.includes("J"), pocket: keys.includes("P") });
const settle = (s, frames = 20) => run(s, `-${frames}`);

// ---------- Levels ----------

test("levels have unique ids in world order, and every world has levels", () => {
  const ids = LEVELS.map((l) => l.id);
  assert.equal(new Set(ids).size, ids.length);
  let prev = [0, 0];
  for (const id of ids) {
    const [w, n] = id.split("-").map(Number);
    assert.ok(w > prev[0] || (w === prev[0] && n === prev[1] + 1), `${id} out of order`);
    assert.ok(WORLDS.some((world) => world.id === w), `${id} has no world`);
    prev = [w, n];
  }
  for (const world of WORLDS) assert.ok(ids.some((id) => id.startsWith(`${world.id}-`)), `world ${world.id} is empty`);
});

test("every level parses with one start, one exit and one gem", () => {
  for (const def of LEVELS) {
    const level = parseLevel(def);
    assert.ok(level.gem, `${def.id} has no gem, so its second star is impossible`);
    assert.ok(Number.isInteger(def.target) && def.target >= 0, `${def.id} target`);
    assert.ok(def.name && def.name.length <= 20, `${def.id} name`);
    assert.ok(level.h <= 14, `${def.id} is too tall for a phone held sideways`);
  }
});

test("every level has a replay that finishes within its placement goal", () => {
  for (const def of LEVELS) {
    const sol = SOLUTIONS[def.id];
    assert.ok(sol?.target, `${def.id} has no target replay`);
    const s = runScript(parseLevel(def), sol.target);
    assert.ok(s.won, `${def.id} target replay does not reach the exit (dead: ${s.dead})`);
    assert.ok(s.placements <= def.target, `${def.id} used ${s.placements} placements, goal ${def.target}`);
  }
});

test("every level has a replay that collects the gem and finishes", () => {
  for (const def of LEVELS) {
    const sol = SOLUTIONS[def.id];
    assert.ok(sol?.gem, `${def.id} has no gem replay`);
    const s = runScript(parseLevel(def), sol.gem);
    assert.ok(s.won && s.gemTaken, `${def.id} gem replay: won ${s.won}, gem ${s.gemTaken}, dead ${s.dead}`);
  }
});

test("the simulation is deterministic", () => {
  const def = LEVELS.find((l) => l.id === "3-2");
  const a = runScript(parseLevel(def), SOLUTIONS["3-2"].target);
  const b = runScript(parseLevel(def), SOLUTIONS["3-2"].target);
  assert.deepEqual({ ...a, level: null, events: null }, { ...b, level: null, events: null });
});

test("stars: finish, gem, and placements within the goal", () => {
  assert.equal(starsFor({ won: false, gemTaken: true, placements: 0 }, 1), 0);
  assert.equal(starsFor({ won: true, gemTaken: false, placements: 2 }, 1), 1);
  assert.equal(starsFor({ won: true, gemTaken: true, placements: 2 }, 1), 2);
  assert.equal(starsFor({ won: true, gemTaken: true, placements: 1 }, 1), 3);
});

// ---------- Movement ----------

test("a full jump clears two tiles but not three", () => {
  const s = make([
    "........",
    "........",
    "........",
    "........",
    "P.......E",
    "#########",
  ].map((r) => r.padEnd(9, ".").slice(0, 9)));
  settle(s);
  const ground = s.player.y;
  let top = ground;
  step(s, press("J"));
  for (let i = 0; i < 40; i++) {
    step(s, press("J"));
    top = Math.min(top, s.player.y);
  }
  const rise = (ground - top) / SUB;
  assert.ok(rise > 32 && rise < 48, `rose ${rise}px`);
});

test("releasing jump early gives a shorter jump", () => {
  const map = ["......", "......", "......", "P....E", "######"];
  const full = make(map);
  const short = make(map);
  settle(full);
  settle(short);
  const peak = (s, hold) => {
    let top = s.player.y;
    for (let i = 0; i < 40; i++) {
      step(s, press(i < hold ? "J" : ""));
      top = Math.min(top, s.player.y);
    }
    return s.player.y - top;
  };
  assert.ok(peak(short, 3) < peak(full, 40) * 0.6);
});

test("you can still jump just after running off a ledge", () => {
  const s = make(["......", "......", "P.....", "##....", "#####E", "######"].map((r) => r.slice(0, 6)));
  settle(s);
  let frames = 0;
  while (s.player.onGround && frames < 200) {
    step(s, press("R"));
    frames++;
  }
  step(s, press("R"));
  step(s, press("RJ"));
  assert.ok(s.events.includes("jump"), "coyote jump");
});

// ---------- Pocket ----------

test("pocket grabs the object in front and placement puts it one tile ahead", () => {
  const s = make(["......", "P.B..E", "######"]);
  settle(s);
  run(s, "R6 -10");
  step(s, press("P"));
  assert.equal(s.pocket?.kind, "block");
  assert.equal(s.objects.length, 0);
  step(s, NO_INPUT);
  const cell = placementCell(s);
  assert.ok(cell.ok);
  step(s, press("P"));
  assert.equal(s.objects.length, 1);
  assert.equal(s.objects[0].x, cell.tx * TILE);
  assert.equal(s.placements, 1);
});

test("objects cannot be placed inside walls", () => {
  const s = make(["......", "P#...E", "######"]);
  settle(s);
  s.pocket = { kind: "block", vy: 0 };
  step(s, press("P"));
  assert.ok(s.events.includes("denied"));
  assert.equal(s.pocket.kind, "block");
  assert.equal(s.placements, 0);
});

test("in mid-air, placement goes directly under your feet and you land on it", () => {
  const s = make(["......", "......", "......", "......", "P....E", "######"]);
  settle(s);
  s.pocket = { kind: "block", vy: 0 };
  for (let i = 0; i < 12; i++) step(s, press("J"));
  step(s, press("JP"));
  const b = s.objects[0];
  assert.ok(b, "placed");
  assert.ok(b.y >= s.player.y + s.player.h, "block is below the feet");
  assert.equal(b.x, Math.floor((s.player.x + s.player.w / 2) / TILE) * TILE);
  settle(s, 40);
  assert.equal(s.player.y + s.player.h, b.y, "standing on the block");
});

test("you cannot pocket the object you are standing on", () => {
  const s = make(["......", "P....E", "B.....", "######"]);
  settle(s, 30);
  assert.equal(pocketTarget(s), null);
  step(s, press("P"));
  assert.equal(s.pocket, null);
});

function incomingWeight(abovePx) {
  const s = make(["......", "......", "......", "......", "......", "P....E", "######"]);
  settle(s);
  const p = s.player;
  p.facing = 1;
  const reachTop = p.y - 10 * SUB;
  s.objects.push({ id: 99, kind: "weight", x: TILE, y: reachTop - TILE - abovePx * SUB, w: TILE, h: TILE, vy: 64 });
  return s;
}

test("a pocket press just before a falling weight arrives still catches it", () => {
  const s = incomingWeight(6);
  assert.equal(pocketTarget(s), null, "not in reach when pressed");
  step(s, press("P"));
  assert.equal(s.pocket, null);
  for (let i = 0; i < PHYS.pocketBuffer && !s.pocket; i++) step(s, NO_INPUT);
  assert.equal(s.pocket?.kind, "weight");
  assert.ok(s.pocket.vy > 0, "kept its downward speed");
});

test("a pocket press long before anything arrives does nothing", () => {
  const s = incomingWeight(200);
  step(s, press("P"));
  for (let i = 0; i < PHYS.pocketBuffer + 2; i++) step(s, NO_INPUT);
  assert.equal(s.pocket, null);
});

// ---------- Objects ----------

test("blocks and springs stay where they are put; weights fall", () => {
  const s = make(["......", "B.S.W.", "......", "......", "P....E", "######"]);
  settle(s, 40);
  const [b, sp, w] = s.objects;
  assert.equal(b.y, 1 * TILE);
  assert.equal(sp.y, 1 * TILE);
  assert.equal(w.y, 4 * TILE, "the weight fell to the floor");
});

test("springs launch the player far higher than a jump", () => {
  const s = make(["......", "......", "......", "......", "......", "......", "......", "P.....", "S....E", "######"]);
  for (let i = 0; i < 20 && !s.events.includes("spring"); i++) step(s, NO_INPUT);
  assert.ok(s.events.includes("spring"));
  const start = s.player.y;
  let top = start;
  for (let i = 0; i < 60; i++) {
    step(s, NO_INPUT);
    top = Math.min(top, s.player.y);
  }
  assert.ok((start - top) / SUB > 80, `rose ${(start - top) / SUB}px`);
});

test("a weight breaks cracked floor only when moving fast", () => {
  const slow = make(["W.....", "======", "P....E", "######"]);
  settle(slow, 30);
  assert.equal(slow.grid[1][0], "=");
  const fast = make(["W.....", "......", "......", "......", "......", "......", "======", "......", "P....E", "######"]);
  settle(fast, 60);
  assert.equal(fast.grid[6][0], ".", "broke");
  assert.ok(fast.objects[0].y > 6 * TILE, "fell through");
});

test("frozen momentum: a pocketed weight keeps its speed when placed", () => {
  const s = make(["......", "......", "P....E", "======", "......", "######"]);
  settle(s);
  s.pocket = { kind: "weight", vy: 90 };
  step(s, press("P"));
  settle(s, 10);
  assert.ok(s.grid[3].includes("."), "the floor broke under a weight placed 0 tiles above it");
  const plain = make(["......", "......", "P....E", "======", "......", "######"]);
  settle(plain);
  plain.pocket = { kind: "weight", vy: 0 };
  step(plain, press("P"));
  settle(plain, 10);
  assert.ok(!plain.grid[3].includes("."), "a still weight does not break it");
});

test("pocketing a moving weight stores its speed", () => {
  const s = make(["......", "......", "P....E", "######"]);
  settle(s);
  s.objects.push({ id: 99, kind: "weight", x: TILE, y: s.player.y, w: TILE, h: TILE, vy: -70 });
  s.player.facing = 1;
  step(s, press("P"));
  assert.equal(s.pocket?.kind, "weight");
  assert.equal(s.pocket.vy, -70);
});

test("fast weights break cracked ceilings too", () => {
  const s = make(["......", "======", "......", "P....E", "######"]);
  settle(s);
  s.pocket = { kind: "weight", vy: -100 };
  step(s, press("P"));
  settle(s, 5);
  assert.ok(s.grid[1].includes("."));
});

test("a switch holds its door open while something rests on it", () => {
  const s = make(["......", "P.s.DE", "######"]);
  settle(s);
  assert.equal(s.doorsOpen, false);
  for (let i = 0; i < 60 && !s.doorsOpen; i++) step(s, press("R"));
  assert.equal(s.doorsOpen, true, "player on the switch");
  s.objects.push({ id: 9, kind: "block", x: 2 * TILE, y: TILE, w: TILE, h: TILE, vy: 0 });
  run(s, "L20 -10");
  assert.equal(s.doorsOpen, true, "block on the switch");
  s.objects = [];
  settle(s, 2);
  assert.equal(s.doorsOpen, false);
});

test("ghost tiles are solid only when lit", () => {
  const s = make(["........", "..L.....", "P.......", "%%%%%%%E", "########"], { dark: true });
  assert.equal(isLit(s, 2, 3), true);
  assert.equal(isLit(s, 7, 3), false);
  settle(s, 20);
  assert.equal(s.player.y + s.player.h, 3 * TILE, "standing on the lit ghost floor");
  s.objects = [];
  settle(s, 20);
  assert.ok(s.player.y + s.player.h > 3 * TILE, "fell through once the light was gone");
});

test("carrying the lantern lights the way", () => {
  const s = make(["......", "......", "P.....", "%%%%%E", "######"], { dark: true });
  assert.equal(isLit(s, 0, 3), false);
  s.pocket = { kind: "lantern", vy: 0 };
  assert.equal(isLit(s, 0, 3), true);
});

test("spikes and pits end the attempt", () => {
  const spikes = make(["P.....", "^....E", "######"]);
  settle(spikes, 30);
  assert.ok(spikes.dead);
  const pit = make(["P.....", ".....E"]);
  settle(pit, 120);
  assert.ok(pit.dead);
});

test("reaching the exit wins and collecting the gem counts", () => {
  const s = make(["......", "P.G..E", "######"]);
  settle(s);
  for (let i = 0; i < 200 && !s.won; i++) step(s, press("R"));
  assert.ok(s.won);
  assert.ok(s.gemTaken);
});

test("the replay format rejects bad tokens", () => {
  assert.throws(() => parseScript("R10 X4"));
  assert.equal(parseScript("RJ3 -2").length, 5);
  assert.equal(PHYS.breakSpeed > 0, true);
});

test("the simulation never reads clocks, randomness or the page", async () => {
  const { readFile } = await import("node:fs/promises");
  const src = (await readFile(new URL("../../app/game/sim.js", import.meta.url), "utf8")).replace(/\/\/.*$/gm, "");
  for (const banned of ["Math.random", "Date", "performance", "document", "window", "localStorage"]) {
    assert.ok(!src.includes(banned), `sim.js uses ${banned}`);
  }
});
