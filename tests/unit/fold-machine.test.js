// Fold 1.19.0: the Springworks clockwork. Its physics is pure, so it is
// tested here: the escapement ticks at the balance's beat, the train lands
// each step with weight and settles, and the gears really mesh.
import test from "node:test";
import assert from "node:assert/strict";
import { createMachine, stepMachine, kick, setMode, layoutTrain, gearAngle, heavyEase, SPRING } from "../../app/fold/machine.js";
import { GEAR_SPECS, pitchRadius } from "../../app/fold/machine-specs.js";

function run(m, seconds, dt = 1 / 60) {
  const events = [];
  for (let t = 0; t < seconds - 1e-9; t += dt) {
    const r = stepMachine(m, dt);
    m = r.m;
    events.push(...r.events);
  }
  return { m, events };
}

test("the escapement ticks twice a swing of the balance, alternating tick and tock", () => {
  const { events } = run(createMachine(), 8);
  // Idle: a 1.6 s period, so 10 ticks in 8 s (one each half swing).
  assert.equal(events.length, 10);
  assert.deepEqual(events.slice(0, 4), ["tick", "tock", "tick", "tock"]);
});

test("the same time in big or small steps gives the same machine (it doesn't hang on the frame rate)", () => {
  const a = run(createMachine(), 3, 1 / 120).m;
  const b = run(createMachine(), 3, 1 / 30).m;
  assert.equal(a.ticks, b.ticks);
  assert.ok(Math.abs(a.angle - b.angle) < 0.05, `${a.angle} vs ${b.angle}`);
});

test("a kick lands with weight: it overshoots, then settles on its target", () => {
  let m = setMode(createMachine(), "jammed"); // no ticks, to watch the one step
  m = { ...m, amp: 0 };
  m = kick(m, 20);
  let peak = 0;
  for (let i = 0; i < 120; i++) {
    m = stepMachine(m, 1 / 120).m;
    peak = Math.max(peak, m.angle);
  }
  assert.ok(peak > 22 && peak < 28, `overshoots by 10 to 40% (peaked at ${peak.toFixed(2)})`);
  m = run(m, 2).m;
  assert.ok(Math.abs(m.angle - 20) < 0.05, `settles at 20 (${m.angle})`);
  assert.ok(SPRING.zeta > 0.2 && SPRING.zeta < 0.6, "underdamped, but not a pogo stick");
});

test("a jam lets the balance die away and stops the ticking", () => {
  let m = run(createMachine(), 2).m;
  m = setMode(m, "jammed");
  const { m: after, events } = run(m, 6);
  assert.ok(after.amp < 8);
  assert.ok(events.length <= 4, `only the last few ticks as it dies (${events.length})`);
  assert.deepEqual(run(after, 4).events, []);
});

test("the gear train meshes: centres a pitch apart, turning the other way at the tooth ratio", () => {
  const { gears, scale } = layoutTrain(390, 460);
  const train = gears.filter((g) => ["great", "wheel", "third", "pinion"].includes(g.id));
  assert.equal(train.length, 4);
  for (let i = 1; i < train.length; i++) {
    const a = train[i - 1];
    const b = train[i];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    const want = (pitchRadius(a.teeth) + pitchRadius(b.teeth)) * scale;
    assert.ok(Math.abs(d - want) < 1e-6, `${a.id}–${b.id} centres ${d} apart, want ${want}`);
    assert.ok(Math.abs(b.ratio / a.ratio + a.teeth / b.teeth) < 1e-9, `${b.id} turns ${-a.teeth / b.teeth}× ${a.id}`);
    assert.equal(GEAR_SPECS[b.id].teeth, b.teeth);
  }
});

test("meshed teeth interleave: where one gear has a tooth, the next has a gap, at every angle", () => {
  const { gears } = layoutTrain(390, 460);
  const train = gears.filter((g) => ["great", "wheel", "third", "pinion"].includes(g.id));
  // A tooth's centre at angle 0 of the art points up (-90°). For a gear at
  // angle θ, the tooth nearest direction φ is off by ((φ + 90 - θ) mod pitch).
  const offset = (g, theta, phi) => {
    const pitch = 360 / g.teeth;
    const x = (((phi + 90 - theta) % pitch) + pitch) % pitch;
    return Math.min(x, pitch - x) / pitch; // 0 = tooth, 0.5 = gap
  };
  for (const turn of [0, 7, 33.3, 190]) {
    for (let i = 1; i < train.length; i++) {
      const a = train[i - 1];
      const b = train[i];
      const dir = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      const oa = offset(a, gearAngle(a, turn), dir);
      const ob = offset(b, gearAngle(b, turn), dir + 180);
      assert.ok(Math.abs(oa + ob - 0.5) < 1e-6 || Math.abs(Math.abs(oa - ob) - 0.5) < 1e-6, `${a.id}/${b.id} at ${turn}°: ${oa.toFixed(3)} and ${ob.toFixed(3)}`);
    }
  }
});

test("a token's ease starts slowly, overshoots its landing a touch, and ends exactly there", () => {
  assert.equal(heavyEase(0), 0);
  assert.equal(heavyEase(1), 1);
  assert.ok(heavyEase(0.2) < 0.05, "slow to start");
  let peak = 0;
  for (let t = 0; t <= 1; t += 0.01) peak = Math.max(peak, heavyEase(t));
  assert.ok(peak > 1.01 && peak < 1.06, `a small overshoot (${peak.toFixed(3)})`);
  for (let t = 0; t < 0.5; t += 0.01) assert.ok(heavyEase(t + 0.01) >= heavyEase(t), "no backing up before it runs");
});
