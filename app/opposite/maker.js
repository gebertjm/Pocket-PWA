// Makes the shapes out of the way, in a worker, so that the picture keeps moving while rooms
// are being made. stage.js asks for them by name through `maker()`, and where there can't be a
// worker they're made here instead, a little at a time.
import { makeBehind, makeHull, makeParts, makeRoom, makeShell, makeStairhead } from "./shell.js";
import { makeFront, makeTown } from "./house.js";

export const MAKES = { shell: makeShell, behind: makeBehind, hull: makeHull, stairhead: makeStairhead, parts: makeParts, front: makeFront, town: makeTown, room: makeRoom };

// Everything in it that can be handed over rather than copied.
function buffers(made, found = []) {
  for (const v of Object.values(made)) { if (v instanceof ArrayBuffer) found.push(v); else if (ArrayBuffer.isView(v)) found.push(v.buffer); else if (v && typeof v === "object" && !Array.isArray(v)) buffers(v, found); }
  return found;
}

if (typeof WorkerGlobalScope !== "undefined" && globalThis instanceof WorkerGlobalScope) {
  globalThis.onmessage = ({ data: { n, name, more } }) => {
    try { const made = MAKES[name](...more); postMessage({ n, made }, buffers(made)); } catch (error) { postMessage({ n, error: String(error) }); }
  };
  postMessage({ ready: true });
}

export function maker() {
  const here = (name, ...more) => new Promise((done, fail) => { setTimeout(() => { try { done(MAKES[name](...more)); } catch (error) { fail(error); } }, 0); });
  let worker = null;
  let n = 0;
  let begun = false;
  const waiting = new Map();
  // A worker that never starts, or stops, leaves its work to be done here.
  const giveUp = () => { worker?.terminate(); worker = null; for (const { name, more, done, fail } of waiting.values()) here(name, ...more).then(done, fail); waiting.clear(); };
  try {
    worker = new Worker(new URL("./maker.js", import.meta.url), { type: "module" });
    worker.onerror = giveUp;
    worker.onmessageerror = giveUp;
    worker.onmessage = ({ data }) => {
      if (data.ready) { begun = true; return; }
      const job = waiting.get(data.n);
      if (!job) return;
      waiting.delete(data.n);
      if (data.error) here(job.name, ...job.more).then(job.done, job.fail); else job.done(data.made);
    };
    setTimeout(() => { if (!begun && worker) giveUp(); }, 8000);
  } catch { worker = null; }
  return {
    make: (name, ...more) => (worker ? new Promise((done, fail) => { n += 1; waiting.set(n, { name, more, done, fail }); worker.postMessage({ n, name, more }); }) : here(name, ...more)),
    close: () => { waiting.clear(); worker?.terminate(); worker = null; },
  };
}
