// Yarn: a thread not yet woven sags between its ends (down, never up); a
// woven one is a cord whose two plies wind round its middle.
import { test } from "node:test";
import assert from "node:assert/strict";
import { slackPath, plyPaths } from "../../app/lattice/yarn.js";

const control = (d) => d.match(/Q(-?[\d.]+) (-?[\d.]+)/).slice(1).map(Number);

test("a slack thread bows downward, more when level and long", () => {
  const [, cyLevel] = control(slackPath({ x: 0, y: 0 }, { x: 200, y: 0 }));
  assert.ok(cyLevel > 10, `level thread sags ${cyLevel}`);
  // Drawn either way round, it still sags down.
  const [, cyBack] = control(slackPath({ x: 200, y: 0 }, { x: 0, y: 0 }));
  assert.ok(cyBack > 10, `reversed thread sags ${cyBack}`);
  const [, cyShort] = control(slackPath({ x: 0, y: 0 }, { x: 60, y: 0 }));
  assert.ok(cyShort < cyLevel, "a short thread sags less");
  // A slope sags below its straight line.
  const [cx, cy] = control(slackPath({ x: 0, y: 0 }, { x: 100, y: 100 }));
  assert.ok(cy > cx, "below the line y = x");
  // A vertical thread bows a little to one side, not down its own length.
  const [vx] = control(slackPath({ x: 0, y: 0 }, { x: 0, y: 200 }));
  assert.ok(Math.abs(vx) > 0 && Math.abs(vx) <= 12, `vertical bow ${vx}`);
});

test("a cord's two plies wind round its middle, half a turn apart", () => {
  const pts = [{ x: 0, y: 0 }, { x: 110, y: 0 }];
  const [a, b] = plyPaths(pts, { amp: 2.6, wave: 11 });
  assert.notEqual(a, b);
  const ys = (d) => [...d.matchAll(/Q(-?[\d.]+) (-?[\d.]+)/g)].map((m) => Number(m[2]));
  // Each strand swings to both sides, within the cord's width.
  for (const d of [a, b]) {
    const y = ys(d);
    assert.ok(Math.max(...y) > 0 && Math.min(...y) < 0);
    assert.ok(Math.max(...y.map(Math.abs)) <= 5.2 + 1e-9);
  }
  // Where one is above, the other is below.
  ys(a).forEach((y, i) => assert.equal(Math.sign(y), -Math.sign(ys(b)[i])));
  // Both end at the thread's far end.
  for (const d of [a, b]) assert.match(d, /110 0$/);
});
