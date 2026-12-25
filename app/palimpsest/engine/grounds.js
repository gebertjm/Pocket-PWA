// The game has more than one piece of ground. Each has content of its own
// (content/index.js), and everything in engine/ is given one and knows no
// other. What lasts between expeditions is about all of them, so the few
// functions that read it look through `content.grounds`. Without it, the
// content given is the only ground there is.

export const groundsOf = (content) => (content.grounds ? Object.values(content.grounds) : [content]);
export const firstGround = (content) => groundsOf(content)[0];
// The ground with this name, or the first.
export const groundNamed = (content, id) => groundsOf(content).find((g) => g.id === id) || firstGround(content);
// The ground a saved expedition is on, by its sheets.
// The last that has it: a ground of two sheets shares its newer one with the
// first ground, and is told by its older.
export const groundOfRun = (content, run) => over(groundsOf(content).findLast((g) => run?.sheets && Object.hasOwn(run.sheets, g.sheet)), run?.yours) || firstGround(content);
// A ground with `over` can be drawn again on top of what was signed there, once
// the player has a plate of their own: `over` has its content for each such
// plate, and the expedition's `yours` says which.
export const over = (ground, yours) => (ground?.over && Object.hasOwn(ground.over, yours ?? "") ? ground.over[yours] : ground);
// A ground may be two sheets, one under the other. `faces` has the content of
// each by its sheet's name, and `run.on` says which is in view. Everything in
// engine/ is given the one in view.
export const facing = (content, run) => (content.faces ? content.faces[run.on] : content);
export const facesOf = (content) => (content.faces ? Object.values(content.faces) : [content]);
// How a save names a ground: the first goes without, as it did when it was the
// only one. Any other comes `after` one. This works on a part of a ground too.
export const tagOf = ({ id, after }) => (after ? { ground: id } : {});
// The ground where a true room stood.
export const homeOf = (content, id) => groundsOf(content).find((g) => Object.hasOwn(g.truth[g.sheet], id)) || null;
