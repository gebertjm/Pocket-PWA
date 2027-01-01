// How sharp a picture this phone can keep up with. It starts sharp, and gives some of that up
// when pictures come slowly. Nothing here knows about the screen, so it can be tested alone.
const LEVELS = [1, 0.82, 0.67, 0.55, 0.45, 0.35];
const SLOW = 22; // milliseconds: under 45 pictures a second
const HOPELESS = 120; // and this is a phone with no graphics chip to speak of
const SETTLE = 6; // pictures let go by after a change, which are often slow
const WINDOW = 24;

const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

export function pacer() {
  let level = 0;
  let skip = SETTLE;
  let seen = [];
  let first = 0; // how slow it was at its sharpest
  let fixed = false;
  let shown = 0;
  let spent = 0;
  const go = (to) => { level = to; skip = SETTLE; seen = []; return LEVELS[level]; };
  return {
    // Hears how long a picture took to come, and answers with a new sharpness if it's time for one.
    note(ms) {
      if (skip > 0 && ms < HOPELESS) { skip -= 1; return null; }
      shown += 1;
      spent += ms;
      if (fixed) return null;
      seen.push(ms);
      if (seen.length >= 3 && level < LEVELS.length - 1 && seen.slice(-3).every((v) => v > HOPELESS)) { first ||= middle(seen); return go(LEVELS.length - 1); }
      if (seen.length < WINDOW) return null;
      const now = middle(seen);
      if (now <= SLOW) { seen = []; return null; }
      first ||= now;
      // A phone saving its battery draws 30 a second whatever it's asked to draw. If a much
      // rougher picture came no sooner, a sharp one costs nothing.
      if (level === 2 && now > first * 0.9 && now < 40) { fixed = true; return go(0); }
      if (level === LEVELS.length - 1) { fixed = true; return null; }
      return go(level + 1);
    },
    report: () => ({ sharp: LEVELS[level], rate: spent ? Math.round((1000 * shown) / spent) : 0 }),
  };
}

// Whether to send another picture yet. Pictures wait in a line to be drawn, and if it's let
// grow, a tap isn't answered until everything before it is done. So no more than two are ever
// waiting, or one when they're slow, and a slow phone gets some time off between them.
export function gate(gl) {
  const line = []; // pictures that were sent and may not be drawn yet
  let slow = 0; // how long the last one took from being sent to being seen as done, if it's slow
  let rest = 0;
  const drawn = ({ sync }) => { const state = gl.clientWaitSync(sync, 0, 0); return state !== gl.TIMEOUT_EXPIRED; };
  return {
    open(now) {
      while (line.length && drawn(line[0])) {
        const { sync, at } = line.shift();
        gl.deleteSync(sync);
        const took = now - at;
        slow = took > 70 ? took : 0;
        rest = slow ? now + Math.min(took * 0.5, 250) : 0;
      }
      return line.length < (slow ? 1 : 2) && now >= rest;
    },
    sent(now) {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (sync) line.push({ sync, at: now });
    },
  };
}
