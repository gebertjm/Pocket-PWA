import assert from "node:assert/strict";
export * from "../../app/opposite/math.js";
// The same, give or take what numbers lose on the way.
export const near = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9, `${a} isn't ${b}`));
