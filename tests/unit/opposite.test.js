// Opposite Number: the parts of its preview that don't need a screen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { add, cross, dot, heading, lookAt, mul, near, nearTurn, perspective, point, project, sub, times, turn } from "./opposite-help.js";
import { aheadText, aside, clearOf, clockText, clockWords, cloudOn, hourOf, shortWay, wayTo } from "../../app/opposite/reckon.js";
import { gate, pacer } from "../../app/opposite/pace.js";
import { lightAt, risen, runsOf, standing, still, THINGS } from "../../app/opposite/stage.js";
import { DOOR, PANE, WAYS, lateAt } from "../../app/opposite/shell.js";
import { MAKES } from "../../app/opposite/maker.js";
import { SETS } from "../../app/opposite/sets.js";
import { ROOMS } from "../../app/opposite/deck.js";
import { PAINT, PAINTS } from "../../app/opposite/paint.js";
import { STRIDE, TRAP } from "../../app/opposite/build.js";

test("a place in front of you lands where it should on the screen", () => {
  // At the back of the room is yaw 0, and there +x is on your left.
  const view = mul(perspective(1.2, 0.5, 0.05, 400), lookAt([0, 1.6, 0], [0, 1.6, 1]));
  near(project(view, [0, 1.6, 5]), [0.5, 0.5]);
  assert.ok(project(view, [1, 1.6, 5])[0] < 0.5);
  assert.ok(project(view, [0, 2, 5])[1] < 0.5);
  assert.equal(project(view, [0, 1.6, -5]), null);
  near(heading(0, 0), [0, 0, 1]);
  near(heading(Math.PI / 2, 0), [1, 0, 0]);
  near(point(turn("y", Math.PI / 2), [0, 0, 1]), [1, 0, 0]);
});

test("a turn goes the short way round, however far you've turned already", () => {
  for (const from of [0, 2, -9, 31]) for (const to of [0, 1, 3, -3]) {
    const end = nearTurn(from, to);
    assert.ok(Math.abs(end - from) <= Math.PI + 1e-9);
    near([Math.sin(end), Math.cos(end)], [Math.sin(to), Math.cos(to)]);
  }
});

test("at the end the house only moves aside, whichever way round you came to it", () => {
  for (const turns of [-2, -1, 0, 1, 3]) for (const by of [0, -0.34]) {
    const yaw = Math.PI + turns * 2 * Math.PI;
    assert.ok(Math.abs(aside(yaw, by) - (yaw + by)) < 1e-9, `${turns} turns round, it goes to ${aside(yaw, by)} from ${yaw}`);
  }
});

test("the clock and the dial", () => {
  assert.deepEqual([8, 12.7, 15.25, 20.6].map(clockText), ["8:00", "12:42", "3:15", "8:36"]);
  assert.deepEqual([8, 11.98, 14.5, 14.75, 24.1].map(clockWords), ["eight o’clock", "twelve o’clock", "half past two", "a quarter to three", "five past twelve"]);
  assert.deepEqual([[0, 0], [2, 0], [0, 5], [4, 15]].map(aheadText), ["right", "2 h ahead", "5 min ahead", "4 h 15 min ahead"]);
  assert.ok(hourOf(0) === 8 && hourOf(1) > 19);
  for (let roll = 0; roll < 1; roll += 0.01) assert.ok(cloudOn(roll) >= 0 && cloudOn(roll) <= 1);
  for (const from of [0, 1, 2]) for (const to of [0, 1, 2]) { const way = shortWay(from, to); assert.ok(Math.abs(way) <= 1); assert.equal((from + way + 3) % 3, to); }
});

test("wherever you tap, you walk to somewhere clear, by way of somewhere clear", () => {
  for (let x = -2.5; x <= 2.5; x += 0.5) for (let z = -1; z <= 5.5; z += 0.5) {
    const to = clearOf([x, z]);
    near(clearOf(to), to);
    for (const from of [[-1.2, 4], [0, 1], [1.2, 2.4]]) {
      const way = wayTo(from, to);
      near(way.at(-1), to);
      // Each leg of it keeps off the furniture: the middle of the room, and the back right.
      [from, ...way].reduce((a, b) => { for (let t = 0; t <= 1; t += 0.05) { const [u, w] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; assert.ok(w <= 1.75 || u < -0.95 || u > 0.8, `from ${from} to ${to}, through ${u.toFixed(2)},${w.toFixed(2)}`); } return b; });
    }
  }
});

// ---------- The light ----------
test("the day goes from morning to night, and on to the next morning, without a jump, whatever it's asked for", () => {
  for (const cloud of [0, 0.4, 1]) {
    let last = lightAt(8, cloud);
    for (let hour = 8; hour <= 31; hour += 0.04) {
      const now = lightAt(hour, cloud);
      for (const key of ["zenith", "horizon", "glow", "sun", "inside", "fill", "toSun"]) now[key].forEach((v, i) => assert.ok(Number.isFinite(v) && Math.abs(v - last[key][i]) < 0.6, `${key} at ${hour}`));
      last = now;
    }
  }
  assert.ok(lightAt(17).sun[0] > 1);
  assert.deepEqual(lightAt(20.6).sun, [0, 0, 0]);
  assert.deepEqual(lightAt(-4), lightAt(8));
  assert.deepEqual(lightAt(40), lightAt(30));
  assert.ok(lightAt(25).zenith[2] < lightAt(20.6).zenith[2] && lightAt(30).zenith[2] > lightAt(25).zenith[2], "darker in the middle of the night, and light by six");
});

// ---------- The dial ----------
test("one room stands at a time, and the next comes up as it goes down", () => {
  const at = Object.values(THINGS).map(([, [x, , z]]) => [x, z]);
  for (const from of [0, 1, 2]) {
    assert.equal(standing({ from, to: from, go: 1 }), from);
    assert.deepEqual([0, 1, 2].map((k) => risen({ from, to: from, go: 1 }, k, at[k])), [0, 1, 2].map((k) => (k === from ? 1 : 0)));
    for (const way of [-1, 1]) {
      const to = (from + way + 3) % 3;
      const dial = (go) => ({ from, to: from + way, go });
      assert.equal(standing(dial(0.2)), from);
      assert.equal(standing(dial(0.9)), to);
      for (const k of [0, 1, 2]) {
        assert.equal(risen(dial(0), k, at[k]), k === from ? 1 : 0);
        assert.equal(risen(dial(1), k, at[k]), k === to ? 1 : 0);
        // Two things in the same place never stand there together.
        for (let go = 0; go <= 1; go += 0.02) assert.ok(risen(dial(go), from, at[k]) + risen(dial(go), to, at[k]) <= 1.0001);
      }
    }
  }
});

test("nothing in the room is later to turn than the turn lasts", () => {
  for (let x = -2; x <= 2; x += 0.5) for (let z = 0; z <= 5; z += 0.5) assert.ok(lateAt([x, z]) >= 0 && lateAt([x, z]) <= 1);
  for (const { at: [x, z] } of Object.values(WAYS)) assert.ok(lateAt([x, z], [x, z]) < 0.05);
});

// ---------- What it's made of ----------
const { front, glass } = MAKES.front();
const parts = MAKES.parts();
const rooms = Object.fromEntries(Object.keys(SETS).map((id) => [id, MAKES.room(id)]));
const made = { ...rooms, shell: MAKES.shell(), behind: MAKES.behind(), hull: MAKES.hull(), stairhead: MAKES.stairhead(), front, glass, ...MAKES.town(), ...Object.fromEntries(Object.entries(parts).flatMap(([name, { solid, glass: pane }]) => [[name, solid], ...(pane ? [[`${name}'s glass`, pane]] : [])])) };
test("every shape is whole: its corners are real places, and its paint exists", () => {
  for (const [name, { data, index, count }] of Object.entries(made)) {
    const corners = data.byteLength / STRIDE;
    const [f, u] = [new Float32Array(data), new Uint8Array(data)];
    assert.ok(Number.isInteger(corners) && corners > 0, name);
    assert.ok(count > 0 && count <= index.length && count % 3 === 0, name);
    for (const i of index) if (i >= corners) assert.fail(`${name} has a corner it doesn't have: ${i}`);
    for (let c = 0; c < corners; c++) {
      const at = c * (STRIDE / 4);
      for (const k of [0, 1, 2, 4, 5, 9, 10, 11]) if (!Number.isFinite(f[at + k])) assert.fail(`${name}, corner ${c}`);
      // A window says which window it is there instead.
      if (name !== "glass" && u[c * STRIDE + 28] >= PAINTS) assert.fail(`${name} has paint ${u[c * STRIDE + 28]}`);
    }
  }
  assert.equal(new Set(Object.values(PAINT)).size, PAINTS);
});

// The walls of a room with these doors, as triangles of nine numbers. It's without its
// furniture, which could only hide a gap.
function wallsOf(id, doors) {
  const out = [];
  const put = ({ data, index }, runs, place = (p) => p) => {
    const [f, u] = [new Float32Array(data), new Uint8Array(data)];
    for (const [from, n] of runs) for (let i = from; i < from + n; i += 3) if (u[index[i] * STRIDE + 32] !== TRAP) out.push([0, 1, 2].map((k) => { const at = index[i + k] * (STRIDE / 4); return place([f[at], f[at + 1], f[at + 2]]); }));
  };
  put(rooms[id], runsOf(rooms[id].parts, doors, { shades: false }));
  put(made.shell, [[0, made.shell.count]]);
  for (const way of doors) { const { at: [x, z], yaw } = WAYS[way]; put(made.doorway, [[0, made.doorway.count]], (p) => add([x, 0, z], point(turn("y", yaw), p))); }
  return out;
}
// Whether a way out of the room is by its window or through one of its doors.
function meant(eye, d, doors) {
  const hits = (axis, at, mid, half, low, high) => { const t = (at - eye[axis]) / d[axis]; if (!(t > 0)) return false; const p = add(eye, times(d, t)); return Math.abs(p[axis ? 0 : 2] - mid) < half + 0.01 && p[1] > low - 0.01 && p[1] < high + 0.01; };
  if (hits(2, 0, 0, PANE.half, PANE.low, PANE.high)) return true;
  return [...doors].some((way) => { const { at: [x, z] } = WAYS[way]; return way === "B" ? hits(2, 5.3, x, DOOR.half, 0, DOOR.high) : hits(0, Math.sign(x) * 2.3, z, DOOR.half, 0, DOOR.high); });
}
const ROUND = 720; // ways to look, going round
// Looks every way from one place, up and down as well, and gives back the looks that got out.
function waysOut(triangles, eye, doors) {
  // Each triangle is only tried for the ways it could be seen in.
  const seen = Array.from({ length: ROUND }, () => []);
  for (const t of triangles) {
    const [a, b, c] = t.map((p) => sub(p, eye));
    const way = [a, b, c].map((p) => Math.atan2(p[2], p[0]));
    const [lo, hi] = [Math.min(...way), Math.max(...way)];
    const put = (from, to) => { for (let i = Math.floor((from / (2 * Math.PI)) * ROUND); i <= Math.ceil((to / (2 * Math.PI)) * ROUND); i++) seen[((i % ROUND) + ROUND) % ROUND].push([a, sub(b, a), sub(c, a)]); };
    if (hi - lo < Math.PI) put(lo, hi);
    else { const turned = way.map((w) => (w < 0 ? w + 2 * Math.PI : w)); const [l, h] = [Math.min(...turned), Math.max(...turned)]; if (h - l < Math.PI) put(l, h); else put(-Math.PI, Math.PI); }
  }
  const out = [];
  for (let i = 0; i < ROUND; i++) for (let pitch = -1.05; pitch < 1.1; pitch += 0.13) {
    const way = ((i + 0.37) / ROUND) * 2 * Math.PI;
    const d = [Math.cos(way) * Math.cos(pitch), Math.sin(pitch), Math.sin(way) * Math.cos(pitch)];
    if (meant(eye, d, doors)) continue;
    const stopped = seen[i].some(([a, e, f]) => {
      const p = cross(d, f);
      const det = dot(e, p);
      if (Math.abs(det) < 1e-12) return false;
      const v = -dot(a, p) / det;
      if (v < -1e-4 || v > 1.0001) return false;
      const q = cross(times(a, -1), e);
      const w = dot(d, q) / det;
      return w >= -1e-4 && v + w <= 1.0001 && dot(f, q) / det > 0;
    });
    if (!stopped) out.push(d.map((n) => n.toFixed(3)).join());
  }
  return out;
}
test("there's no gap in a room: the only ways out are its window and its doors", () => {
  const places = [[-1.15, 1.25], [0.95, 2.375], [0.33, 0.5]];
  for (const [n, id] of Object.keys(SETS).entries()) for (const doors of id === "cellar" ? [""] : ["LRB", ["", "L", "RB", "B"][n % 4]]) {
    const triangles = wallsOf(id, doors);
    const [x, z] = places[n % 3];
    const out = waysOut(triangles, [x, 1.6, z], doors);
    assert.deepEqual(out.slice(0, 5), [], `${id} with ${doors || "no"} doors, from ${x},${z}: ${out.length} ways out`);
  }
});
test("and the test for gaps can tell when there is one", () => {
  const { parts: runs } = rooms.study;
  const open = wallsOf("study", "").filter((t) => !t.every(([x, , z]) => x > 1.99 && z > 1.9 && z < 2.3));
  assert.ok(runs.fillR[1] > 0);
  assert.ok(waysOut(open, [0, 1.6, 1.3], "").length > 20);
});

test("it stays light enough for a phone to draw", () => {
  const size = (names) => names.reduce((n, name) => n + made[name].count / 3, 0);
  for (const id of Object.keys(rooms)) assert.ok(size([id]) < 30000, `${size([id])} triangles in ${id}`);
  assert.ok(size(["front", "glass", "town", "ground"]) < 80000, `${size(["front", "glass", "town", "ground"])} outside`);
});

test("every room can be drawn, and has a lamp and a clock inside its walls and something to touch", () => {
  assert.deepEqual(Object.keys(SETS).sort(), [...ROOMS.map(({ id }) => id), "cellar", "keeper"].sort());
  for (const [id, { lamp, clock, touch, dark }] of Object.entries(SETS)) for (const [x, y, z] of [lamp.at, touch?.at, clock?.at].filter(Boolean)) assert.ok(Math.abs(x) <= 2.05 && y > 0 && y < 3.1 && z >= 0 && z <= 5.05 && (clock || dark), `${id}: ${[x, y, z]}`);
  assert.equal(still().here, null);
});

// ---------- Keeping up ----------
const feed = (pace, ms, n) => { const said = []; for (let i = 0; i < n; i++) { const next = pace.note(typeof ms === "function" ? ms() : ms); if (next !== null) said.push(next); } return said; };
test("a phone that keeps up stays sharp", () => {
  const pace = pacer();
  assert.deepEqual(feed(pace, 16.7, 2000), []);
  assert.deepEqual(pace.report(), { sharp: 1, rate: 60 });
});
test("one that falls behind gives up sharpness until it keeps up, and no more", () => {
  const pace = pacer();
  let sharp = 1;
  for (let i = 0; i < 1500; i++) sharp = pace.note(8 + 30 * sharp * sharp) ?? sharp;
  assert.ok(sharp < 1 && sharp >= 0.55, String(sharp));
  assert.ok(8 + 30 * sharp * sharp <= 22);
  assert.equal(pace.report().sharp, sharp);
});
test("one that's saving its battery isn't made rough for nothing", () => {
  const pace = pacer();
  const said = feed(pace, 33.3, 2000);
  assert.equal(said.at(-1), 1);
  assert.ok(said.length <= 3);
  assert.equal(pace.report().rate, 30);
});
test("one with no graphics chip goes straight to the roughest", () => {
  assert.deepEqual(feed(pacer(), 400, 3), [0.35]);
});
test("one slow picture changes nothing", () => {
  const pace = pacer();
  let n = 0;
  assert.deepEqual(feed(pace, () => (++n % 40 ? 16.7 : 300), 1200), []);
});

// A phone that takes `each` ms to draw a picture, one after another, asked for one 60 times a
// second. Gives back how many were waiting at worst, how many it drew, and how long it was idle.
function queueOf(each, secs = 4) {
  let now = 0;
  let free = 0; // when it'll have drawn everything it's been sent
  let idle = 0;
  const gl = { TIMEOUT_EXPIRED: 1, fenceSync: () => ({ done: free }), flush() {}, deleteSync() {}, clientWaitSync: ({ done }) => (now >= done ? 0 : 1) };
  const way = gate(gl);
  let most = 0;
  let drawn = 0;
  for (; now < secs * 1000; now += 1000 / 60) {
    if (!way.open(now)) continue;
    idle += Math.max(0, now - free);
    free = Math.max(free, now) + each;
    drawn += 1;
    way.sent(now);
    most = Math.max(most, (free - now) / each);
  }
  return { most, rate: drawn / secs, idle: idle / (secs * 1000) };
}
test("pictures never pile up, so a tap isn't kept waiting behind them", () => {
  for (const each of [5, 14, 18, 30, 60, 150, 500]) {
    const { most } = queueOf(each);
    assert.ok(most <= 2.01, `${each} ms a picture: ${most.toFixed(1)} waiting`);
  }
  // One that keeps up draws as fast as it can, and one that's very slow gets time off.
  assert.ok(queueOf(14).rate > 59, `${queueOf(14).rate}`);
  assert.ok(queueOf(18).rate > 50, `${queueOf(18).rate}`);
  assert.ok(queueOf(200).idle > 0.2, `${queueOf(200).idle}`);
});
