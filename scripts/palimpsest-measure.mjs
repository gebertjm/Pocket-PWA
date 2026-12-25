// Run inside the page (Playwright's evaluate), so each function has to stand on
// its own. The browser tests and `npm run room` share them.

export const WIDE = "'DejaVu Sans', sans-serif"; // as wide as a phone's fallback font gets

// Whether the room on screen fits, and everything in it can be tapped.
export function measure(wide) {
  const root = document.querySelector("#palimpsest");
  const box = (n) => n.getBoundingClientRect();
  const things = [...root.querySelectorAll("[data-touch]")];
  // No room's name is broken in the middle of a word, whatever the font.
  const lines = (n) => { const r = document.createRange(); r.selectNodeContents(n); return new Set([...r.getClientRects()].map((b) => Math.round(b.y))).size; };
  const broken = () => [...root.querySelectorAll(".pal-exits span")].filter((n) => lines(n) > n.textContent.split(" ").length).map((n) => n.textContent);
  const narrow = broken();
  root.style.fontFamily = wide;
  return {
    broken: [...narrow, ...broken()],
    across: root.scrollWidth - innerWidth, down: root.scrollHeight - innerHeight,
    small: [...things.map((n) => n.querySelector("rect")), ...root.querySelectorAll("button")].filter((n) => box(n).width < 43.5 || box(n).height < 43.5).map((n) => n.outerHTML.slice(0, 90)),
    // A tap on a thing's mark must reach that thing and not its neighbour.
    wrong: things.filter((n) => n.querySelector(".pal-touch__mark")).filter((n) => { const b = box(n.querySelector(".pal-touch__mark")); return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.closest("[data-touch]") !== n; }).map((n) => n.dataset.touch),
    reach: things.filter((n) => !n.querySelector(".pal-touch__mark")).length,
  };
}

// Shows a room by itself, posed (see poses() in palimpsest-paper.mjs). `extra`
// is a plate and scene that the game doesn't have, for trying one out. `sheet`
// is for a ground of two sheets: the one to stand on.
export async function stand({ plate, pose, extra = null, ground = "institute", sheet = null, drawn = plate }) {
  const from = (path) => import(new URL(`palimpsest/${path}`, document.baseURI).href);
  const [{ CONTENT }, { newExpedition, turned }, { sceneScreen }, drawings] = await Promise.all([from("content/index.js"), from("engine/expedition.js"), from("ui/scene.js"), from(`scenes/${drawn}.js`)]);
  const all = CONTENT.grounds[ground];
  const here = all.faces?.[sheet] || (all.middle?.sheet === sheet ? all.middle : all);
  const content = extra ? { ...here, plates: { ...here.plates, [plate]: extra.plate }, scenes: { ...here.scenes, [plate]: extra.scene } } : here;
  let run = newExpedition(extra ? content : all, { seed: "K7M2QX" });
  if (run.other?.on === here.sheet) run = turned(run);
  if (here === all.middle) run = { ...run, on: here.sheet, other: undefined };
  if (pose.done) Object.assign(run, { pockets: pose.pockets, from: { ...run.from, solved: Object.keys(content.puzzles) } });
  run.sheets = { ...run.sheets, [content.sheet]: [{ plate, at: [1, 1], turn: 0 }] };
  const nothing = () => {};
  const root = document.querySelector("#palimpsest");
  root.style.fontFamily = "";
  sceneScreen(content, root, {
    run, index: 0, drawing: (state) => drawings[plate](Object.assign(state, pose, { there: state.there })),
    lasting: () => ({ known: new Set(pose.done ? Object.keys(content.documents) : []), attested: new Set(pose.done ? ["twelfth", "vat"] : []), kept: new Set(pose.done ? Object.keys(CONTENT.epilogue.things) : []) }),
    onWalk: nothing, onPlan: nothing, onRead: nothing, onJournal: nothing, onAct: nothing,
  });
}
