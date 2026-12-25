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
export const groundOfRun = (content, run) => groundsOf(content).find((g) => run?.sheets && Object.hasOwn(run.sheets, g.sheet)) || firstGround(content);
// How a save names a ground: the first goes without, as it did when it was the
// only one. Any other comes `after` one. This works on a part of a ground too.
export const tagOf = ({ id, after }) => (after ? { ground: id } : {});
// The ground where a true room stood.
export const homeOf = (content, id) => groundsOf(content).find((g) => Object.hasOwn(g.truth[g.sheet], id)) || null;
