// Stash & Dash simulation. Pure and deterministic: no DOM, no clocks, no
// randomness. Positions and speeds are integers in sub-pixels (1px = 16), so
// the same inputs always give the same result on every device.

export const SUB = 16;
export const TILE = 16 * SUB;

export const PHYS = Object.freeze({
  runMax: 26,
  accelGround: 3,
  accelAir: 2,
  decelGround: 4,
  decelAir: 1,
  gravity: 4,
  maxFall: 96,
  jumpVel: 74,
  coyote: 6,
  buffer: 6,
  pocketBuffer: 8,
  springVel: 108,
  breakSpeed: 80,
  reach: 14 * SUB,
  lightRadius: 56 * SUB,
  beltSpeed: 16,
  balloonRise: 12,
});

const PLAYER_W = 10 * SUB;
const PLAYER_H = 12 * SUB;
const SOLID_KINDS = new Set(["block", "spring", "weight", "balloon"]);
export const POCKETABLE = ["block", "spring", "weight", "lantern", "balloon"];
const OBJECT_CHARS = { B: "block", S: "spring", W: "weight", L: "lantern", O: "balloon" };
const STATIC_CHARS = new Set([".", "#", "^", "s", "D", "=", "%", "<", ">", "t", "T", "d"]);
// Belt tiles and the way they carry whatever rests on them.
export const BELTS = { "<": -1, ">": 1 };
// Switch tiles and the door tiles they open.
const SWITCHES = { s: "D", t: "T" };
const BALLOON_GONE = -3 * TILE;

// ---------- Levels ----------

export function parseLevel(def) {
  const rows = def.map;
  const h = rows.length;
  const w = rows[0].length;
  const grid = [];
  const objects = [];
  let start = null;
  let exit = null;
  let gem = null;
  for (let ty = 0; ty < h; ty++) {
    if (rows[ty].length !== w) throw new Error(`${def.id}: row ${ty} is ${rows[ty].length} wide, expected ${w}`);
    const row = [];
    for (let tx = 0; tx < w; tx++) {
      const c = rows[ty][tx];
      if (c === "P") {
        if (start) throw new Error(`${def.id}: more than one P`);
        start = { tx, ty };
        row.push(".");
      } else if (c === "E") {
        if (exit) throw new Error(`${def.id}: more than one E`);
        exit = { tx, ty };
        row.push(".");
      } else if (c === "G") {
        if (gem) throw new Error(`${def.id}: more than one G`);
        gem = { tx, ty };
        row.push(".");
      } else if (OBJECT_CHARS[c]) {
        objects.push({ kind: OBJECT_CHARS[c], tx, ty });
        row.push(".");
      } else if (STATIC_CHARS.has(c)) {
        row.push(c);
      } else {
        throw new Error(`${def.id}: unknown tile "${c}" at ${tx},${ty}`);
      }
    }
    grid.push(row);
  }
  if (!start) throw new Error(`${def.id}: no P`);
  if (!exit) throw new Error(`${def.id}: no E`);
  const doorKinds = new Set(grid.flat().filter((c) => c === "D" || c === "T" || c === "d"));
  return { ...def, w, h, grid, objects, start, exit, gem, doorKinds };
}

export function createState(level) {
  let nextId = 1;
  const p = {
    x: level.start.tx * TILE + (TILE - PLAYER_W) / 2,
    y: (level.start.ty + 1) * TILE - PLAYER_H,
    w: PLAYER_W,
    h: PLAYER_H,
    vx: 0,
    vy: 0,
    facing: 1,
    onGround: false,
    coyote: 0,
    buffer: 0,
    jumping: false,
    pocketBuffer: 0,
    prevJump: false,
    prevPocket: false,
  };
  return {
    level,
    grid: level.grid.map((row) => row.slice()),
    w: level.w,
    h: level.h,
    player: p,
    objects: level.objects.map((o) => ({
      id: nextId++,
      kind: o.kind,
      x: o.tx * TILE,
      y: o.ty * TILE,
      w: TILE,
      h: TILE,
      vy: 0,
    })),
    nextId,
    pocket: null,
    doorsOpen: false, // D doors (switch s)
    tOpen: false, // T doors (switch t)
    dOpen: true, // d doors: open unless switch s is pressed
    gemTaken: false,
    placements: 0,
    frame: 0,
    won: false,
    dead: false,
    events: [],
  };
}

// With shareGrid, the copy shares the tile grid until a tile changes (used by
// the level solver, which clones many states).
export function cloneState(s, { shareGrid = false } = {}) {
  return {
    ...s,
    grid: shareGrid ? s.grid : s.grid.map((row) => row.slice()),
    gridShared: shareGrid,
    player: { ...s.player },
    objects: s.objects.map((o) => ({ ...o })),
    pocket: s.pocket && { ...s.pocket },
    events: [],
  };
}

// ---------- Geometry ----------

const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const tileRect = (tx, ty) => ({ x: tx * TILE, y: ty * TILE, w: TILE, h: TILE, tx, ty });

export function lights(s) {
  if (!s.level.dark) return [];
  const out = s.objects
    .filter((o) => o.kind === "lantern")
    .map((o) => ({ x: o.x + o.w / 2, y: o.y + o.h / 2 }));
  if (s.pocket && s.pocket.kind === "lantern") {
    out.push({ x: s.player.x + s.player.w / 2, y: s.player.y + s.player.h / 2 });
  }
  return out;
}

export function isLit(s, tx, ty, lightList = lights(s)) {
  const cx = tx * TILE + TILE / 2;
  const cy = ty * TILE + TILE / 2;
  const r2 = PHYS.lightRadius * PHYS.lightRadius;
  return lightList.some((l) => (l.x - cx) ** 2 + (l.y - cy) ** 2 <= r2);
}

// Is static tile (tx, ty) solid for a body whose position before this move was
// `before`? Sides of the map are walls; the top is open sky and the bottom is a
// pit. A ghost tile that lights up around a body never traps it.
function tileSolid(s, tx, ty, before, lightList) {
  if (tx < 0 || tx >= s.w) return true;
  if (ty < 0 || ty >= s.h) return false;
  const c = s.grid[ty][tx];
  if (c === "#" || c === "=" || c === "<" || c === ">") return true;
  if (c === "D") return !s.doorsOpen;
  if (c === "T") return !s.tOpen;
  if (c === "d") return !s.dOpen;
  if (c === "%") return isLit(s, tx, ty, lightList) && !(before && overlaps(before, tileRect(tx, ty)));
  return false;
}

// Solid rectangles overlapping `box`, for `body` (excluded from objects), which
// was at `before` at the start of this move.
function solidsAt(s, box, body, lightList, withPlayer = false, before = null) {
  const out = [];
  const tx0 = Math.floor(box.x / TILE);
  const tx1 = Math.floor((box.x + box.w - 1) / TILE);
  const ty0 = Math.floor(box.y / TILE);
  const ty1 = Math.floor((box.y + box.h - 1) / TILE);
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      if (tileSolid(s, tx, ty, before, lightList)) out.push({ ...tileRect(tx, ty), tile: s.grid[ty]?.[tx] ?? "#" });
    }
  }
  for (const o of s.objects) {
    if (o !== body && SOLID_KINDS.has(o.kind) && overlaps(box, o)) out.push({ x: o.x, y: o.y, w: o.w, h: o.h, object: o });
  }
  if (withPlayer && overlaps(box, s.player)) out.push({ ...s.player, isPlayer: true });
  return out;
}

function moveX(s, body, dx, lightList, withPlayer = false) {
  if (!dx) return [];
  const before = { x: body.x, y: body.y, w: body.w, h: body.h };
  body.x += dx;
  const hits = solidsAt(s, body, body, lightList, withPlayer, before);
  if (!hits.length) return [];
  body.x = dx > 0 ? Math.min(...hits.map((r) => r.x)) - body.w : Math.max(...hits.map((r) => r.x + r.w));
  return hits;
}

function moveY(s, body, dy, lightList, withPlayer = false) {
  if (!dy) return [];
  const before = { x: body.x, y: body.y, w: body.w, h: body.h };
  body.y += dy;
  const hits = solidsAt(s, body, body, lightList, withPlayer, before);
  if (!hits.length) return [];
  body.y = dy > 0 ? Math.min(...hits.map((r) => r.y)) - body.h : Math.max(...hits.map((r) => r.y + r.h));
  return hits;
}

// ---------- Pocket ----------

function standingOn(p, o) {
  return o.y === p.y + p.h && o.x < p.x + p.w && p.x < o.x + o.w;
}

export function pocketTarget(s) {
  const p = s.player;
  const reach =
    p.facing > 0
      ? { x: p.x + p.w / 2, y: p.y - 10 * SUB, w: p.w / 2 + PHYS.reach, h: p.h + 10 * SUB }
      : { x: p.x - PHYS.reach, y: p.y - 10 * SUB, w: p.w / 2 + PHYS.reach, h: p.h + 10 * SUB };
  const px = p.x + p.w / 2;
  const py = p.y + p.h / 2;
  let best = null;
  let bestD = Infinity;
  for (const o of s.objects) {
    if (!overlaps(reach, o) || standingOn(p, o)) continue;
    const d = (o.x + o.w / 2 - px) ** 2 + (o.y + o.h / 2 - py) ** 2;
    if (d < bestD) {
      best = o;
      bestD = d;
    }
  }
  return best;
}

// Where the pocketed object would go, and whether it fits.
export function placementCell(s) {
  const p = s.player;
  let tx;
  let ty;
  if (p.onGround) {
    tx = p.facing > 0 ? Math.ceil((p.x + p.w) / TILE) : Math.floor(p.x / TILE) - 1;
    ty = Math.floor((p.y + p.h - 1) / TILE);
  } else {
    tx = Math.floor((p.x + p.w / 2) / TILE);
    ty = Math.ceil((p.y + p.h) / TILE);
  }
  return { tx, ty, ok: canPlace(s, tx, ty) };
}

function canPlace(s, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= s.w || ty >= s.h) return false;
  if (![".", "^", "s", "t"].includes(s.grid[ty][tx])) return false;
  const { exit, gem } = s.level;
  if (exit.tx === tx && exit.ty === ty) return false;
  if (gem && !s.gemTaken && gem.tx === tx && gem.ty === ty) return false;
  const cell = tileRect(tx, ty);
  if (overlaps(cell, s.player)) return false;
  return !s.objects.some((o) => overlaps(cell, o));
}

function grab(s) {
  const target = pocketTarget(s);
  if (!target) return false;
  s.objects = s.objects.filter((o) => o !== target);
  s.pocket = { kind: target.kind, vy: target.kind === "weight" ? target.vy : 0 };
  s.player.pocketBuffer = 0;
  s.events.push("pocket");
  return true;
}

function usePocket(s) {
  if (!s.pocket) {
    // Nothing in reach yet: keep trying for a few frames, so a press just
    // before a falling weight arrives still catches it.
    if (!grab(s)) s.player.pocketBuffer = PHYS.pocketBuffer;
    return;
  }
  const cell = placementCell(s);
  if (!cell.ok) {
    s.events.push("denied");
    return;
  }
  s.objects.push({
    id: s.nextId++,
    kind: s.pocket.kind,
    x: cell.tx * TILE,
    y: cell.ty * TILE,
    w: TILE,
    h: TILE,
    vy: s.pocket.vy,
  });
  s.pocket = null;
  s.placements += 1;
  s.events.push("place");
}

// ---------- Step ----------

// A door never closes on a body standing in its doorway.
function updateDoors(s) {
  const bodies = [s.player, ...s.objects.filter((o) => SOLID_KINDS.has(o.kind))];
  const pressed = { s: false, t: false };
  const blocked = { D: false, T: false, d: false };
  for (let ty = 0; ty < s.h; ty++) {
    for (let tx = 0; tx < s.w; tx++) {
      const c = s.grid[ty][tx];
      if (SWITCHES[c]) {
        const plate = { x: tx * TILE, y: (ty + 1) * TILE - 4 * SUB, w: TILE, h: 4 * SUB };
        if (bodies.some((b) => overlaps(plate, b))) pressed[c] = true;
      } else if (c in blocked && bodies.some((b) => overlaps(tileRect(tx, ty), b))) {
        blocked[c] = true;
      }
    }
  }
  const set = (key, door, open) => {
    if (open !== s[key] && s.level.doorKinds?.has(door)) s.events.push(open ? "door-open" : "door-close");
    s[key] = open;
  };
  set("doorsOpen", "D", pressed.s || blocked.D);
  set("tOpen", "T", pressed.t || blocked.T);
  set("dOpen", "d", !pressed.s || blocked.d);
}

// The belt carrying a body that rests on top of it: the tile under its
// centre, or else under whichever edge holds it up.
function beltUnder(s, body) {
  const ty = Math.floor((body.y + body.h) / TILE);
  if ((body.y + body.h) % TILE !== 0 || ty < 0 || ty >= s.h) return 0;
  const row = s.grid[ty];
  const at = (x) => row[Math.floor(x / TILE)];
  const mid = at(body.x + body.w / 2);
  if (mid in BELTS) return BELTS[mid];
  if (mid === "#" || mid === "=") return 0; // resting mostly on solid ground
  return BELTS[at(body.x)] || BELTS[at(body.x + body.w - 1)] || 0;
}

function stepPlayer(s, input, lightList) {
  const p = s.player;
  const jumpPressed = input.jump && !p.prevJump;
  const pocketPressed = input.pocket && !p.prevPocket;
  p.prevJump = input.jump;
  p.prevPocket = input.pocket;

  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir) {
    p.vx = Math.max(-PHYS.runMax, Math.min(PHYS.runMax, p.vx + dir * (p.onGround ? PHYS.accelGround : PHYS.accelAir)));
    p.facing = dir;
  } else {
    const decel = p.onGround ? PHYS.decelGround : PHYS.decelAir;
    p.vx = p.vx > 0 ? Math.max(0, p.vx - decel) : Math.min(0, p.vx + decel);
  }

  p.buffer = jumpPressed ? PHYS.buffer : Math.max(0, p.buffer - 1);
  p.coyote = p.onGround ? PHYS.coyote : Math.max(0, p.coyote - 1);
  if (p.buffer > 0 && p.coyote > 0) {
    p.vy = -PHYS.jumpVel;
    p.buffer = 0;
    p.coyote = 0;
    p.onGround = false;
    p.jumping = true;
    s.events.push("jump");
  }
  if (p.jumping && !input.jump && p.vy < 0) {
    p.vy = Math.trunc(p.vy / 2);
    p.jumping = false;
  }
  if (p.vy >= 0) p.jumping = false;

  p.vy = Math.min(p.vy + PHYS.gravity, PHYS.maxFall);
  if (moveX(s, p, p.vx, lightList).length) p.vx = 0;
  const fall = p.vy;
  const hits = moveY(s, p, p.vy, lightList);
  if (hits.length && fall > 0) {
    if (hits.some((r) => r.object && r.object.kind === "spring")) {
      p.vy = -PHYS.springVel;
      p.onGround = false;
      p.jumping = false;
      s.events.push("spring");
    } else {
      if (fall > 40) s.events.push("land");
      p.vy = 0;
      p.onGround = true;
    }
  } else {
    if (hits.length) p.vy = 0; // bumped a ceiling
    p.onGround = false;
  }

  if (p.onGround) {
    const belt = beltUnder(s, p);
    if (belt) moveX(s, p, belt * PHYS.beltSpeed, lightList);
  }

  if (pocketPressed) usePocket(s);
  else if (p.pocketBuffer > 0 && !s.pocket) {
    p.pocketBuffer -= 1;
    if (!grab(s) && p.pocketBuffer === 0) s.events.push("denied");
  }
}

function stepWeights(s, lightList) {
  // A weight that falls out of the level is gone for good.
  if (s.objects.some((o) => o.kind === "weight" && o.y > (s.h + 2) * TILE)) {
    s.objects = s.objects.filter((o) => !(o.kind === "weight" && o.y > (s.h + 2) * TILE));
  }
  for (const o of s.objects) {
    if (o.kind !== "weight") continue;
    o.vy = Math.min(o.vy + PHYS.gravity, PHYS.maxFall);
    const prevY = o.y;
    const speed = o.vy;
    const p = s.player;
    // Falling weights rest on the player's head; rising ones never lift the player.
    const playerBelow = speed > 0 && prevY + o.h <= p.y;
    let hits = moveY(s, o, speed, lightList, playerBelow);
    if (!hits.length) continue;
    const cracked = hits.filter((r) => r.tile === "=");
    if (cracked.length && Math.abs(speed) >= PHYS.breakSpeed) {
      if (s.gridShared) {
        s.grid = s.grid.map((row) => row.slice());
        s.gridShared = false;
      }
      for (const r of cracked) s.grid[r.ty][r.tx] = ".";
      s.events.push("break");
      o.y = prevY;
      hits = moveY(s, o, speed, lightList, playerBelow);
      if (!hits.length) continue;
    }
    if (speed > 0 && hits.some((r) => r.object && r.object.kind === "spring")) {
      o.vy = -PHYS.springVel;
      s.events.push("spring");
      continue;
    }
    if (Math.abs(speed) > 40) s.events.push("thud");
    o.vy = 0;
    if (speed > 0) {
      const belt = beltUnder(s, o);
      if (belt) moveX(s, o, belt * PHYS.beltSpeed, lightList, true);
    }
  }
}

// Balloons rise until something stops them, lifting the player if they stand
// on top. Anything else on top (a weight, a block above) holds them down.
function stepBalloons(s, lightList) {
  const p = s.player;
  for (const o of s.objects) {
    if (o.kind !== "balloon") continue;
    let rise = PHYS.balloonRise;
    if (p.vy >= 0 && standingOn(p, o)) {
      const y0 = p.y;
      moveY(s, p, -rise, lightList);
      rise = y0 - p.y;
      if (rise <= 0) continue;
    }
    moveY(s, o, -rise, lightList, true);
  }
  const gone = s.objects.filter((o) => o.kind === "balloon" && o.y < BALLOON_GONE);
  if (gone.length) {
    s.objects = s.objects.filter((o) => !gone.includes(o));
    s.events.push("float-away");
  }
}

function checkPlayer(s) {
  const p = s.player;
  if (p.y > (s.h + 2) * TILE) {
    s.dead = true;
    s.events.push("die");
    return;
  }
  const ty0 = Math.floor(p.y / TILE);
  const ty1 = Math.floor((p.y + p.h - 1) / TILE);
  const tx0 = Math.floor(p.x / TILE);
  const tx1 = Math.floor((p.x + p.w - 1) / TILE);
  for (let ty = Math.max(0, ty0); ty <= Math.min(s.h - 1, ty1); ty++) {
    for (let tx = Math.max(0, tx0); tx <= Math.min(s.w - 1, tx1); tx++) {
      if (s.grid[ty][tx] !== "^") continue;
      const spike = { x: tx * TILE + 2 * SUB, y: ty * TILE + 8 * SUB, w: 12 * SUB, h: 8 * SUB };
      if (overlaps(spike, p)) {
        s.dead = true;
        s.events.push("die");
        return;
      }
    }
  }
  const { gem, exit } = s.level;
  if (gem && !s.gemTaken) {
    const r = { x: gem.tx * TILE + 3 * SUB, y: gem.ty * TILE + 3 * SUB, w: 10 * SUB, h: 10 * SUB };
    if (overlaps(r, p)) {
      s.gemTaken = true;
      s.events.push("gem");
    }
  }
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h / 2;
  if (Math.floor(cx / TILE) === exit.tx && Math.floor(cy / TILE) === exit.ty) {
    s.won = true;
    s.events.push("win");
  }
}

export const NO_INPUT = Object.freeze({ left: false, right: false, jump: false, pocket: false });

// Advance one frame (1/60 s). Mutates and returns `s`; `s.events` lists what
// happened this frame (for sound, vibration and effects).
export function step(s, input = NO_INPUT) {
  s.events = [];
  if (s.won || s.dead) return s;
  s.frame += 1;
  updateDoors(s);
  const lightList = lights(s);
  stepPlayer(s, input, lightList);
  stepWeights(s, lights(s));
  stepBalloons(s, lights(s));
  checkPlayer(s);
  return s;
}

// ---------- Replays ----------
// A compact input script: space-separated "<keys><frames>" tokens, where keys
// are any of L, R, J, P (held) or "-" for nothing. "RJ12" holds right and jump
// for 12 frames. Jump and pocket act when pressed, so release between uses.

export function parseScript(script) {
  const frames = [];
  for (const token of script.trim().split(/\s+/)) {
    const m = token.match(/^([LRJP-]+)(\d+)$/);
    if (!m) throw new Error(`bad replay token "${token}"`);
    const input = {
      left: m[1].includes("L"),
      right: m[1].includes("R"),
      jump: m[1].includes("J"),
      pocket: m[1].includes("P"),
    };
    for (let i = 0; i < Number(m[2]); i++) frames.push(input);
  }
  return frames;
}

export function runScript(level, script) {
  const s = createState(level);
  for (const input of parseScript(script)) {
    step(s, input);
    if (s.won || s.dead) break;
  }
  return s;
}

export function starsFor({ won, gemTaken, placements }, target) {
  if (!won) return 0;
  return 1 + (gemTaken ? 1 : 0) + (placements <= target ? 1 : 0);
}
