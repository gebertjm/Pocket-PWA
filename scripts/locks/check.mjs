// Checks Locksmiths' numbers, over many more locks than the tests try, in about half a minute.
//   npm run check:locks [-- how many goes at each of the sample of locks (300)]
// It prints no lock's parts and no way in.
import { KINDS, LOCKS, SIZES, isGood, lockOf, run } from "../../app/locks/rules.js";
import { fairOf, shapeOf } from "../../app/locks/fair.js";
import { LEARN, dayLock } from "../../app/locks/more.js";
import { read, toCode } from "../../app/locks/code.js";
import { OPEN, SHUT, STUCK, bits, crack, press, rng } from "./careful.mjs";

const goes = Number(process.argv[2] ?? 300);
const r = rng(1);
let wrong = 0;
const fail = (text) => { wrong++; console.log(`WRONG: ${text}`); };

// The rules are written twice, and have to agree about every press.
let presses = 0;
for (let i = 0; i < 6000; i++) {
  const n = Math.floor(r() * LOCKS);
  const [lock, fast] = [lockOf(n), bits(lockOf(n))];
  const order = Array.from({ length: lock.pins }, (_, p) => p).sort(() => r() - 0.5);
  let [up, last, loose] = [0, -1, false];
  for (let j = 0; j < order.length; j++) {
    const p = order[j];
    const [a, b] = [run(lock, order.slice(0, j + 1)), press(fast, up, last, loose, p)];
    presses++;
    const want = { 0: null, [STUCK]: "stuck", [OPEN]: "open", [SHUT]: "shut" }[b];
    if (want === undefined ? a.end !== "fell" || a.fell.reduce((s, x) => s | (1 << x), 0) !== b : a.end !== want) fail(`lock ${n} at press ${j + 1}`);
    if (b) break;
    if (fast.lie[p] & ~up) loose = true;
    up |= 1 << p;
    last = p;
  }
}
console.log(`The two sets of rules agree over ${presses} presses.`);

// Every lock that opens has a fair number, and a sample of them is played again.
const good = { 4: 0, 5: 0 };
const shapes = new Set();
for (let n = 0; n < LOCKS; n += 3) if (isGood(n)) { good[lockOf(n).pins] += 3; if (n % 7 === 0) { if (!fairOf(n)) fail(`lock ${n} has no fair number`); shapes.add(shapeOf(n)); } }
console.log(`${LOCKS} locks can be built with ${SIZES.join(" or ")} pins, and about ${good[4] + good[5]} of them open.`);
const sample = [...LEARN, ...[...shapes].filter((n) => lockOf(n).parts.length === KINDS.length).sort(() => r() - 0.5).slice(0, 24)];
let most = 0;
for (const n of sample) {
  let sum = 0;
  for (let i = 0; i < goes; i++) sum += crack(lockOf(n), r);
  const off = Math.abs(sum / goes - fairOf(n));
  most = Math.max(most, off);
  if (off > 0.85) fail(`lock ${n} takes ${(sum / goes).toFixed(2)} on average, and says ${fairOf(n)}`);
}
console.log(`${sample.length} fair numbers played again, ${goes} goes each. The furthest off was ${most.toFixed(2)}.`);

// Three years of daily locks.
const days = {};
for (let day = 20000; day < 21095; day++) { const n = dayLock(day); if (!isGood(n) || read(toCode(n)).locks[0] !== n) fail(`the lock of day ${day}`); days[fairOf(n)] = (days[fairOf(n)] ?? 0) + 1; }
console.log(`Daily locks by fair number: ${Object.entries(days).map(([fair, many]) => `${many} of ${fair}`).join(", ")}.`);
if (wrong) process.exitCode = 1;
