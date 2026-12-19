// The Loom, era I: the hub, four lanes and the crossroads between them.
// Positions are in map units (the screen scales them); the hub is at 0,0 and
// the lanes run out along the diagonals, clockwise from the top right.
//
// Node kinds:
//   hub       where the Needle starts
//   trial     a stage; clearing it weaves it. `exits` name its wardens' exits
//   lore      a story stone: cheap, and the way into a lane's cluster
//   cache     free to weave, and gives Thread
//   charm     an ability to bring into trials
//   root      a lasting perk on the Loom
//   waystone  fast travel between waystones, and a place to hold
//   shuttle   turns one notch every Beat; only its arms connect
//   gate      the way to era II; needs Warden seals
//
// Era II, the Weft, adds:
//   spring    weaving it lowers the Fray by 1; drawing on it again (Thread)
//             lowers it by 1 more, once
//   doctrine  where you change your Doctrine (4 Thread)
//   vault     free to weave, and gives more Thread than a cache
//   ordeal    (a trial with `ordeal`) no par; clearing it gives a Key and
//             lowers the Fray by 1
//   pattern   the Gate of the Pattern, the way to era III; needs reach seals
// A node with `motif` is one of its reach's four pattern nodes.
//
// Era III, the Pattern, adds (see PATTERN_FACE below):
//   passage   nothing: free to weave, and woven by stepping on it
//   anchor    where your Spool's line starts, and where it is tied off
//   catch     a stop partway along a float
//   beacon    weaving it lights the map 3 threads round it, for good
//   treadle   stepping on it raises its set of threads (`treadle`) in its
//             region and lowers the others
//   eddy      a still spot partway along a float: you stop there only with
//             the Grip root; without it the float carries you past
//   stitch    a node on the Face with its twin under it on the Reverse; the
//             stitch thread between them ("a/b") is crossed for no Beat
// A trial with `hidden` shows as a passage until you stand next to it; one
// with `charm` gives that charm once cleared, and one with `eases` lowers
// the Fray by that much. The Heart's trial (`heart`), once cleared, lights
// the whole Pattern and becomes a waystone.
//
// Threads: "a-b" plain; "a>b" a tide, flowing a to b while the tide is out
// and b to a while it is in; "a:exit-b" opens once trial a is cleared by that
// exit. A shuttle's spokes are threads too. In the Weft: "a*b" is tied shut
// by a Knot until a Key unties it, and "a^b" is a Warden stair (from an era I
// Warden trial), open once you hold that lane's seal and the Gate is woven.
// The south adds "a=b", a Snag (crossing costs Thread instead of a Beat), and
// "a~b", a frayed thread (it snaps after FRAY_HOLDS crossings until mended).
// The Pattern adds floats (LOOM.floats): one thread from stop to stop that
// carries you past the beads between, some of them tidal; "a#2b", a
// thread of treadle set 2, open while that set is raised in its region (or
// while a laid line runs along it); and "a%b", a Heart Knot: a Knot that a
// Pattern Warden's seal unties, not a Key.

export const TIDE = 4; // the tide turns every 4 Beats
export const ERA_ONE_SLOTS = 1; // charms you can bring into one trial
export const STAIR_BEATS = 3; // climbing a Warden stair
export const FRAY_EVERY = 10; // Beats in the Weft for each level of the Fray
export const FRAY_PATIENT = 14; // ...with the Patient Hand
export const DOCTRINE_CHANGE = 4; // Thread to change your Doctrine later
export const DRIFTER_THREAD = 3; // Thread for beating a Drifter
export const FRAY_HOLDS = 2; // crossings a frayed thread holds for
export const MEND_THREAD = 2; // Thread to mend a frayed thread
export const SPRING_DRAW = 4; // Thread for the first draw on a woven Spring again
export const SPRING_DRAW_STEP = 6; // ...and this much more for each draw after it
// Era III, the Pattern.
export const SPOOL = 12; // lengths of line you carry into the Pattern
export const BOBBIN_SPOOL = 6; // more with the Bobbin root
export const WARDEN_SPOOL = 2; // more for each Pattern Warden's first relic
export const SPOOL_FRAY = 2; // fewer for each level of the Fray above 1
export const SPOOL_MIN = SPOOL - SPOOL_FRAY * 3; // at Fray 4 with nothing to help
export const SIGHT = 1; // threads you can see along in the Pattern
export const BEACON_SIGHT = 3; // ...round a woven beacon
export const PATTERN_SLOW = 2; // a Beat in the Pattern counts 1/2 toward the Fray
export const SEARCHING_SPOOL = 4; // fewer lengths with the Searching Hand

export const CHARM_INFO = {
  ferryman: { name: "Ferryman", text: "Cross one current against its flow." },
  mason: { name: "Mason", text: "The first crumbling bridge you cross holds." },
  linchpin: { name: "Linchpin", text: "Once, turn a gear you stand on by one notch." },
  wind: { name: "Second wind", text: "Regain 4 HP anywhere, once." },
  undertow: { name: "Undertow", text: "Once, turn a current next to you around for the rest of the trial." },
  vanguard: { name: "Vanguard", text: "Your first fight strikes the foe's weakest side." },
  escapement: { name: "Escapement", text: "Once, stand still for a step while patrols walk and gears turn." },
  briarwalk: { name: "Briarwalk", text: "Thorns cost you no HP." },
  unwind: { name: "Unwind", text: "Once, turn a gear you stand on back a notch." },
  oar: { name: "Oar", text: "Row against any current, for 1 HP each time (the Ferryman goes first)." },
  signet: { name: "Signet", text: "Seals ask 2 less of you." },
  picklock: { name: "Picklock", text: "Once, open a lock without a key." },
};

export const ROOT_INFO = {
  stillness: { name: "Stillness", text: "Holding costs no Thread." },
  wayfarer: { name: "Wayfarer", text: "Hold anywhere, not only at a waystone." },
  thrift: { name: "Thrift", text: "Weaving costs 1 less Thread (never below 1)." },
  tithe: { name: "Tithe", text: "+2 Thread for each Warden seal." },
  locksmith: { name: "Locksmith", text: "+1 Key." },
  stride: { name: "Stride", text: "In the Weft, a step with the tide costs no Beat." },
  tinker: { name: "Tinker", text: "Snags cost no Thread." },
  mender: { name: "Mender", text: "Mending is free, and drawing on a Spring again costs half." },
  lamplighter: { name: "Lamplighter", text: "In the Pattern you see 2 threads round you, not 1." },
  bobbin: { name: "Bobbin", text: `Your Spool holds ${BOBBIN_SPOOL} more lengths.` },
  heddlehook: { name: "Heddle-hook", text: "Work a treadle from a node next to it, for 1 Beat." },
  grip: { name: "Grip", text: "Stop at an eddy partway along a float, or ride on past it." },
};

// Each reach's pattern: weave all four of its motif nodes and the bonus
// applies at the start of every Weft trial. Pars assume no Motif.
export const MOTIFS = {
  ramparts: { name: "Ramparts motif", bonus: { atk: 1 }, text: "+1 Might in every Weft trial." },
  shoals: { name: "Shoals motif", bonus: { hp: 2 }, text: "+2 max HP in every Weft trial." },
  foundry: { name: "Foundry motif", bonus: { shards: 2 }, text: "Start every Weft trial with 2 shards." },
  tangle: { name: "Tangle motif", bonus: { def: 1 }, text: "+1 Guard in every Weft trial." },
  // The Pattern's motifs help you move, not fight.
  selvage: { name: "Selvage motif", bonus: {}, spool: 2, text: "Your Spool holds 2 more lengths." },
  heddles: { name: "Heddles motif", bonus: {}, text: "Your map shows every treadle set as it is: it is never out of date." },
  floats: { name: "Floats motif", bonus: {}, text: "Floats cost no Beats." },
  underweave: { name: "Underweave motif", bonus: {}, text: "Your sight reaches through stitches to the other layer." },
};

// A rule for the whole of eras II and III, chosen when you weave the Gate.
export const DOCTRINES = {
  swift: { name: "The Swift Hand", gain: "Walking in the Weft (not the Pattern) costs a Beat only on every second step.", cost: "Holding costs 1 more Thread." },
  patient: { name: "The Patient Hand", gain: `The Fray rises every ${FRAY_PATIENT} Beats instead of ${FRAY_EVERY}.`, cost: "Snags cost 2 Thread." },
  thrifty: { name: "The Thrifty Hand", gain: "Caches and vaults in the Weft give 1 more Thread.", cost: "One charm slot in Weft trials, not two." },
  // Opens with the Gate of the Pattern, and can be taken there too.
  searching: {
    name: "The Searching Hand", pattern: true,
    gain: "In the Pattern you see 1 thread further.", cost: `Your Spool holds ${SEARCHING_SPOOL} fewer lengths.`,
  },
};

export const COSTS = {
  lore: 1, cache: 0, charm: 3, root: 3, waystone: 2, shuttle: 1, gate: 0, spring: 3, doctrine: 2, vault: 0, pattern: 0,
  passage: 0, anchor: 0, catch: 0, beacon: 2, treadle: 0, eddy: 0, stitch: 0,
};
// The Weft's nodes cost more (and the Pattern's).
export const WEFT_COSTS = { lore: 2, charm: 4, root: 4, waystone: 3 };
export const CACHE_THREAD = 2;
export const VAULT_THREAD = 4;

// Tutorial chapters a lane's trials ask you to have won first.
export const LANES = [
  {
    key: "tides", p: "t", name: "Tides", angle: -45, needs: [4, 7], charm: "ferryman", root: "stillness",
    teaches: "Currents and waxing foes", centre: "waystone",
    lore: "The first weavers followed the water. Where it ran one way, they learned to wait for the turn.",
    trials: { 1: "Low water", 2: "Undertow", W: "The Tidewarden" },
    tides: "tC>t2 tC>tH tR>tC",
  },
  {
    key: "clockwork", p: "c", name: "Clockwork", angle: 45, needs: [9, 10], charm: "linchpin", root: "wayfarer",
    teaches: "Gears and patrols", centre: "shuttle", arms: [0, 2],
    lore: "Every wheel here was cut by hand. They turn whether you watch them or not.",
    trials: { 1: "Mainspring", 2: "Night watch", W: "The Clockwarden" },
  },
  {
    key: "wilds", p: "w", name: "Wilds", angle: 135, needs: [5, 12], charm: "mason", root: "thrift",
    teaches: "Frail bridges and thorns", centre: "waystone",
    lore: "Nothing here is built to last. Cross quickly, and leave a little blood on the briars.",
    trials: { 1: "Rope and bramble", 2: "Briar hollow", W: "The Wildwarden" },
    tides: "wC>wR",
  },
  {
    key: "bulwark", p: "b", name: "Bulwark", angle: 225, needs: [6, 11], charm: "wind", root: "tithe",
    teaches: "Seals and flanks", centre: "shuttle", arms: [0, 3],
    lore: "The walls remember every blow. Strike where they are thin, and only when you are ready.",
    trials: { 1: "Postern", 2: "Curtain wall", W: "The Bulwarden" },
  },
];

// Crossroads sit between each lane and the next one clockwise.
export const CROSSROADS = [
  { id: "xE", angle: 0, from: "tides", to: "clockwork", name: "Tidemill", needs: [4, 9] },
  { id: "xS", angle: 90, from: "clockwork", to: "wilds", name: "Rusted orchard", needs: [9, 5] },
  { id: "xW", angle: 180, from: "wilds", to: "bulwark", name: "Fallen keep", needs: [5, 6] },
  { id: "xN", angle: 270, from: "bulwark", to: "tides", name: "Floodgate", needs: [6, 4] },
];

const round = (x) => Math.round(x * 100) / 100;
// A point `u` out along a lane and `v` to its clockwise side.
function local(angle, u, v) {
  const a = (angle * Math.PI) / 180;
  return [round(u * Math.cos(a) - v * Math.sin(a)), round(u * Math.sin(a) + v * Math.cos(a))];
}
const polar = (angle, r) => local(angle, r, 0);
const ring = (angle, k) => local(angle, 3.6 + 1.15 * Math.cos((k * Math.PI) / 180), 1.15 * Math.sin((k * Math.PI) / 180));

function build() {
  const nodes = { hub: { kind: "hub", at: [0, 0], name: "The Hub" } };
  const threads = [];
  const laneOf = Object.fromEntries(LANES.map((l) => [l.key, l]));
  const cw = Object.fromEntries(CROSSROADS.map((x) => [x.from, x]));
  const ccw = Object.fromEntries(CROSSROADS.map((x) => [x.to, x]));
  for (const l of LANES) {
    const { p, angle } = l;
    const lane = l.key;
    nodes[`${p}1`] = { kind: "trial", lane, at: polar(angle, 2), name: l.trials[1], needs: l.needs, exits: ["on", "side"] };
    nodes[`${p}L`] = { kind: "lore", lane, at: ring(angle, -130), name: `${l.name} lore`, text: l.lore };
    nodes[`${p}K`] = { kind: "cache", lane, at: ring(angle, 130), name: `${l.name} cache` };
    nodes[`${p}H`] = { kind: "charm", lane, at: ring(angle, -50), name: "Charm", charm: l.charm };
    nodes[`${p}R`] = { kind: "root", lane, at: ring(angle, 50), name: "Root", root: l.root };
    nodes[`${p}2`] = { kind: "trial", lane, at: polar(angle, 5.3), name: l.trials[2], needs: l.needs, exits: ["deep", "cross"] };
    nodes[`${p}W`] = { kind: "trial", lane, at: polar(angle, 6.9), name: l.trials.W, needs: l.needs, seal: lane };
    threads.push(`hub-${p}1`, `${p}1:on-${p}L`, `${p}1:side-${cw[lane].id}`, `${p}2:deep-${p}W`, `${p}2:cross-${ccw[lane].id}`);
    const spokes = [`${p}L`, `${p}H`, `${p}2`, `${p}R`, `${p}K`];
    if (l.centre === "shuttle") {
      nodes[`${p}C`] = { kind: "shuttle", lane, at: polar(angle, 3.6), name: `${l.name} shuttle`, spokes, arms: l.arms };
      // A waystone off to the side gives a way round the shuttle.
      nodes[`${p}Y`] = { kind: "waystone", lane, at: local(angle, 5.7, 1.6), name: `${l.name} waystone` };
      threads.push(`${p}R-${p}Y`, `${p}Y-${p}2`);
    } else {
      nodes[`${p}C`] = { kind: "waystone", lane, at: polar(angle, 3.6), name: `${l.name} waystone` };
      const tidal = new Set((l.tides || "").split(/\s+/).filter(Boolean).map((t) => t.split(">").sort().join("-")));
      for (const t of (l.tides || "").split(/\s+/).filter(Boolean)) threads.push(t);
      for (const s of spokes) if (!tidal.has([`${p}C`, s].sort().join("-"))) threads.push(`${p}C-${s}`);
    }
  }
  for (const x of CROSSROADS) {
    const a = laneOf[x.from];
    const b = laneOf[x.to];
    nodes[x.id] = {
      kind: "trial", lane: null, at: polar(x.angle, 4.75), name: x.name, needs: x.needs, exits: [x.from, x.to],
    };
    threads.push(`${x.id}:${x.from}-${a.p}K`, `${x.id}:${x.to}-${b.p}H`);
  }
  nodes.gate = { kind: "gate", at: polar(270, 7.6), name: "Gate of the Weft", seals: 2 };
  threads.push("xN-gate");
  const drifters = buildWeft(nodes, threads);
  const floats = buildPattern(nodes, threads, drifters);
  return { nodes, threads: threads.join(" "), drifters, floats };
}

// ---------- Era II, the Weft ----------

// Gatefield lies past the Gate; a reach lies past each era I Warden.
const GATEFIELD = {
  gW: { kind: "waystone", at: [0, -9.2], name: "Gatefield waystone" },
  gD: { kind: "doctrine", at: [-1.9, -10.3], name: "Doctrine" },
  gS: { kind: "spring", at: [1.9, -10.3], name: "Gatefield spring" },
  gO: {
    kind: "trial", at: [0, -11.4], name: "The First Weave", ordeal: "roots",
    text: "An Ordeal: no par. You start with 8 HP, and 2 more for every root you own.",
  },
  gV: { kind: "vault", at: [0, -12.9], name: "Gatefield vault" },
};

export const REACHES = [
  {
    key: "ramparts", p: "r", name: "Ramparts", lane: "bulwark", flip: false, charm: "vanguard", root: "locksmith",
    teaches: "Knots and approaches",
    lore: "The old weavers walled the edge of the Warp. Every gate in the wall was tied shut, and every knot was tied by hand.",
    trials: { 1: "Sally port", X: "Barbican", 2: "The bailey", 3: "Sapper's breach", W: "The Wallwarden" },
    // The threads into a trial that each approach covers.
    approaches: { 2: { low: "b g", high: "f c" }, 3: { yard: "b", breach: "e" }, W: { vault: "d", gate: "g" } },
  },
  {
    key: "shoals", p: "s", name: "Shoals", lane: "tides", flip: true, charm: "undertow", root: "stride",
    teaches: "Drifters and deep tides",
    lore: "Past the Tidewarden the water never settles. Things drift here that were never woven.",
    trials: { 1: "Tidepool", X: "Breakwater", 2: "Riptide", 3: "The wreck", W: "The Shoalwarden" },
    tides: "b>2 2>f f>h",
    drifters: [
      { id: "dWrack", name: "Wrack", route: "c d W g 2" },
      { id: "dBrine", name: "Brine", route: "b 3 e g 2" },
    ],
  },
  {
    key: "foundry", p: "f", name: "Foundry", lane: "clockwork", flip: true, flipY: true, south: true, charm: "escapement", root: "tinker",
    teaches: "Snags",
    lore: "Past the Clockwarden the old weavers forged their needles. The hooks they left in the threads still catch.",
    trials: { 1: "Slag stair", X: "Bellows", 2: "The crucible", 3: "Cogwork", W: "The Forgewarden" },
    // Shortcuts across the reach that cost Thread instead of a Beat.
    snags: "a=h b=g",
  },
  {
    key: "tangle", p: "n", name: "Tangle", lane: "wilds", flip: false, flipY: true, south: true, charm: "briarwalk", root: "mender",
    teaches: "Frayed threads",
    lore: "Past the Wildwarden the Weft has grown back over itself. Its threads hold, for a while.",
    trials: { 1: "Bramble gate", X: "Thornfield", 2: "The snarl", 3: "Rotten bridge", W: "The Briarwarden" },
    // Threads that hold for two crossings, then snap until mended.
    frays: "b-2 2-g f-h",
  },
];

// The ring road: down the west side from the Ramparts to the Tangle, and the
// east side from the Shoals (past a Knot) to the Foundry.
const RING = {
  west1: { kind: "cache", at: [-12.6, -3.6], name: "West road cache" },
  west2: { kind: "waystone", at: [-13.2, 0], name: "West road waystone" },
  west3: {
    kind: "lore", at: [-12.6, 3.6], name: "West road lore",
    text: "The ring road was the weavers' own: they walked it every season, mending as they went.",
  },
  east1: {
    kind: "lore", at: [12.6, -3.6], name: "East road lore",
    text: "Someone tied the east road shut, and never came back to untie it.",
  },
  east2: { kind: "waystone", at: [13.2, 0], name: "East road waystone" },
  east3: { kind: "cache", at: [12.6, 3.6], name: "East road cache" },
};
const RING_THREADS = "r3-west1 west1-west2 west2-west3 west3-n3 s3*east1 east1-east2 east2-east3 east3-f3";

// The Hollow, between the Tangle and the Foundry: the south road through it,
// two trials, The Long Count and the Gate of the Pattern.
const HOLLOW = {
  hL: {
    kind: "lore", at: [-3.4, 10.2], name: "Hollow lore",
    text: "Every thread of the Weft runs down to the Hollow. The weavers counted them here, one by one.",
  },
  hW: { kind: "waystone", at: [0, 10.0], name: "Hollow waystone" },
  hR: { kind: "cache", at: [3.4, 10.2], name: "Hollow cache" },
  hA: { kind: "trial", at: [-1.9, 11.6], name: "The hollow way" },
  hB: { kind: "trial", at: [1.9, 11.6], name: "Last light" },
  hO: {
    kind: "trial", at: [0, 12.9], name: "The Long Count", ordeal: "count",
    text: "An Ordeal: no par. Its wardens' might is 4 and the Fray; its third star is a win at Fray 1 or lower.",
  },
  hP: { kind: "pattern", at: [0, 14.4], name: "Gate of the Pattern", seals: 3 },
};
// The south reaches' X trials open onto the Hollow road by their "on" exit.
const HOLLOW_THREADS = "nX:on-hL hL-hW hW-hR fX:on-hR hW-hA hW-hB hA-hO hB-hO hO-hP";
// The Gleaner walks the south road, back and forth past the waystone.
const GLEANER = { id: "dGleaner", name: "Gleaner", route: ["hL", "hW", "hR", "hW"], phase: 0 };

// One reach's layout, from the diagram: the Warden in the far corner, trial 1
// where the stair lands, trial X where Gatefield's road comes in, trial 3
// toward the next reach round the ring. Positions in diagram units.
const REACH_AT = {
  1: [196, 206], X: [204, 96], 2: [118, 150], 3: [52, 206], W: [46, 84],
  a: [150, 214], b: [96, 196], c: [160, 112], d: [104, 88], e: [30, 150], f: [168, 168], g: [74, 128], h: [214, 150],
};
const REACH_NODES = { a: "cache", b: "waystone", c: "charm", d: "vault", e: "root", f: "spring", g: "lore", h: "cache" };
// Each reach's four pattern nodes (its Motif).
const MOTIF_AT = ["a", "c", "g", "h"];
const REACH_THREADS = "1:on-f 1:side-a X:on-h X:side-c a-b b-3 b-2 2-f f-h c-2 c*d d-W 2-g g-W g-e e*3";
// In the south there is no road from Gatefield: trial X is entered from the
// reach's road cache, and its "on" exit leads down to the Hollow instead.
const SOUTH_SWAP = { "X:on-h": "h-X" };

function buildWeft(nodes, threads) {
  // A Weft node may never take an era I node's id.
  const place = (id, n) => {
    if (nodes[id]) throw new Error(`loom: node ${id} is placed twice`);
    nodes[id] = n;
  };
  for (const [id, n] of Object.entries(GATEFIELD)) place(id, { era: 2, region: "gatefield", ...n });
  threads.push("gate-gW gW-gO gW-gD gW-gS gD-gO gS-gO gO*gV");
  const drifters = [];
  for (const r of REACHES) {
    const { p } = r;
    const id = (k) => `${p}${k}`;
    const at = (k) => {
      const [x, y] = REACH_AT[k];
      const mx = round(-12.9 + x / 32);
      const my = round(-13.6 + y / 32);
      return [r.flip ? -mx : mx, r.flipY ? -my : my];
    };
    const base = { era: 2, region: r.key };
    for (const k of ["1", "X", "2", "3", "W"]) {
      const n = { ...base, kind: "trial", at: at(k), name: r.trials[k] };
      if (k === "1" || k === "X") n.exits = ["on", "side"];
      if (k === "W") n.seal = r.key;
      const ways = r.approaches?.[k];
      if (ways) n.approaches = Object.fromEntries(Object.entries(ways).map(([w, list]) => [w, list.split(" ").map(id)]));
      place(id(k), n);
    }
    const kinds = REACH_NODES;
    for (const k of Object.keys(kinds)) {
      const n = { ...base, kind: kinds[k], at: at(k), name: `${r.name} ${kinds[k]}` };
      if (kinds[k] === "charm") n.charm = r.charm;
      if (kinds[k] === "root") n.root = r.root;
      if (kinds[k] === "lore") n.text = r.lore;
      if (k === "h") n.name = `${r.name} cache by the road`;
      if (MOTIF_AT.includes(k)) n.motif = r.key;
      place(id(k), n);
    }
    const tidal = new Set((r.tides || "").split(" ").filter(Boolean).map((t) => t.split(">").sort().join("-")));
    const frayed = new Set((r.frays || "").split(" ").filter(Boolean).map((t) => t.split("-").sort().join("-")));
    for (const t0 of REACH_THREADS.split(" ")) {
      const t = (r.south && SOUTH_SWAP[t0]) || t0;
      const m = t.match(/^(\w)(:\w+)?([-*])(\w)$/);
      const [, a, exit, sym, b] = m;
      const pair = [a, b].sort().join("-");
      if (tidal.has(pair)) continue;
      threads.push(`${id(a)}${exit || ""}${frayed.has(pair) ? "~" : sym}${id(b)}`);
    }
    for (const t of (r.snags || "").split(" ").filter(Boolean)) {
      const [a, b] = t.split("=");
      threads.push(`${id(a)}=${id(b)}`);
    }
    for (const t of (r.tides || "").split(" ").filter(Boolean)) {
      const [a, b] = t.split(">");
      threads.push(`${id(a)}>${id(b)}`);
    }
    const lane = LANES.find((l) => l.key === r.lane);
    threads.push(`${lane.p}W^${id(1)}`);
    for (const d of r.drifters || []) drifters.push({ id: d.id, name: d.name, route: d.route.split(" ").map(id), phase: d.phase || 0 });
  }
  threads.push("gD-rX gS-sX");
  for (const [id, n] of Object.entries(RING)) place(id, { era: 2, region: "ring", ...n });
  for (const [id, n] of Object.entries(HOLLOW)) place(id, { era: 2, region: "hollow", ...n });
  threads.push(RING_THREADS, HOLLOW_THREADS);
  drifters.push(GLEANER);
  return drifters;
}

// ---------- Era III, the Pattern ----------

// The Pattern's Face, drawn as a maze: a node every second character of every
// second line (cell c, r is at column 2c of line 2r), the links between them
// in the characters between. Node ids come from the cell (p<c>_<r>), so a
// node keeps its id however the drawing around it changes.
//   o passage   A anchor   E the anchor by the Gate   C catch   B beacon
//   K cache     L lore     S spring    R root         W trial
//   m a passage that is one of its region's motif nodes
//   T treadle   e eddy      Q charm     X stitch (through to the other layer)
//   * a bead: a float passes over it (not a node)
// Links: - | plain; = ! a float; > < v ^ a tidal float, flowing that way
// while the tide is out and back while it is in; 1 2 3 a thread of that
// treadle set. On the Reverse also: ~ a frayed thread, x a Knot, + a Heart
// Knot (untied with a Pattern Warden's seal).
// 0.10.0 built the Threshold (under the Gate) and the Selvage, the ring road
// round the whole cloth. 0.11.0 adds the Heddles (west, inside the Selvage:
// three treadle sets) and the Floats (east: eddies and tidal floats). 1.0.0
// adds the Heart in the middle: walled in on the Face, a spiral round The
// Whole Cloth, reached only by the stitch up from the Knotwork.
export const PATTERN_FACE = `
B=*=*=*=*=A-m-o           o-m-A=*=*=*=*=o
!             |           |             !
*             o-o o-E o-o-o             *
!             | | |   |   |             !
*             o K o-o-o   R             *
!             |   | |     |             !
*             A-o-o L A-o o             *
!               |     | | |             !
*             o-o-o-o-o B-o             *
!                                       !
*                           L=*=e=*=m   *
!                                   |   !
C-K   m-K-R                       X o   *
v       2                         | |   !
*       A-X                     o-A-o-R-C
v       |                       | !     ^
*       o-o-o       L       S-o-o *     *
v       | 3 |       |         |   !     ^
*     o1o o-W       A-X-A     W-o-e     *
v     |   | |   |   |   |     |   !     ^
*   T-o   m o   K   o   o o-o-o   *     *
v     |   2 |   |   |   | |   |   !     ^
A-L-m-A-o-o o-T o-o-W-o-o o<*<e<*<C-K   *
!     |   1 |   |   |   | |       !     ^
*     L   o-K   o   o   o m-X     *     *
!     |   |     |   |   | !       !     ^
*   T-o   m     A-o-o-o-o *       o-m-K-A
!     3   |         |     !       |     !
*   m2o-o-A-X       B     *       A     *
!     | 1                 !       |     !
*     B Q                 R>*>e>*>K     *
!                             |         !
C-S                         m-Q         *
!                                       !
*               o-o-A-o-o               *
!               |   |   |               !
*             X-o-o-W-o-o               *
!               |   |   |               !
*               o   o   o               *
!               |   |   |               !
o=*=*=*=*=A-o-o-o-o-o-o-o-o-o-C=*=*=*=*=B`;

const FACE_KIND = {
  o: "passage", m: "passage", A: "anchor", E: "anchor", C: "catch", B: "beacon",
  K: "cache", L: "lore", S: "spring", R: "root", W: "trial",
  T: "treadle", e: "eddy", Q: "charm", X: "stitch",
};
// What the drawing can't say: names, lore, roots and the trial.
const FACE_SPECIAL = {
  "10_1": { name: "Anchor by the Gate" },
  "10_3": {
    name: "Threshold lore",
    text: "Past the Gate there is no light but what you carry. The weavers came in on a line, and tied it off wherever they meant to come back.",
  },
  "13_2": { root: "lamplighter" },
  "1_11": {
    name: "Selvage lore",
    text: "The selvage is the cloth's own edge, woven tight so the rest won't fray. Whatever unpicks it has been at work a long time.",
  },
  "19_7": { root: "bobbin" },
  "10_18": {
    name: "The Selvagewarden", seal: "selvage",
    // Which neighbour each approach comes in from.
    approaches: { north: ["p10_17"], west: ["p9_18"], east: ["p11_18"], south: ["p10_19"] },
  },
  // The Heddles.
  "3_12": {
    name: "Heddles lore",
    text: "A heddle lifts its threads all at once, so the shuttle can pass. Lift one set and the others fall. Lay a line along a thread and it stays where you left it.",
  },
  "7_11": { treadle: "1" },
  "2_10": { treadle: "2" },
  "2_13": { treadle: "3" },
  "5_6": { root: "heddlehook" },
  "4_15": { charm: "unwind" },
  "6_9": {
    name: "The Heddlewarden", seal: "heddles",
    approaches: { north: ["p6_8"], west: ["p5_9"], south: ["p6_10"] },
  },
  // The Floats.
  "14_5": {
    name: "Floats lore",
    text: "A float is a thread that skips the weave below it. Step on and it carries you to its end. Where the water is still you might stop, if you can find a grip.",
  },
  "16_5": { motif: "floats" },
  "13_15": { root: "grip" },
  "15_16": { charm: "oar" },
  "15_9": {
    name: "The Floatwarden", seal: "floats",
    approaches: { north: ["p15_8"], east: ["p16_9"], south: ["p15_10"] },
  },
  // The Heart.
  "10_8": {
    name: "Heart lore",
    text: "Every thread of the cloth passes through here once. The weavers finished it last, from the inside, and walked out along the spiral.",
  },
  "10_11": {
    name: "The Whole Cloth", ordeal: "cloth", heart: true,
    text: "An Ordeal: no par. You start with 8 HP, and 2 more for every root you own in the Pattern. Its third star is a win with all 16 of the Pattern's motifs found.",
    approaches: { north: ["p10_10"], east: ["p11_11"], south: ["p10_12"], west: ["p9_11"] },
  },
};
// The Pattern's Reverse, the cloth's underside: a second layer under the
// Face, drawn the same way (from row 6). A stitch (X) is a node on both
// layers at the same cell, joined by a stitch thread: a step through costs
// no Beat. The Reverse has its own walls. 0.12.0 builds the Underweave
// (under the Heddles and the Floats, and round under the Selvagewarden's
// yard) and the Knotwork (under the Heart: three Knots, and the three Heart
// Knots on the stitch up into the Heart).
export const PATTERN_REVERSE = `
                    S           L X
                    |           | |
      A-o-X         o         o-o-A
      |   |         x         |   |
      o   o     A-o-o-o-o-o-o-o   o
      |   |     |       |     |   |
      m-o-o-o-o~o   o+X A     o-o-o
      |         |   +   |     |   |
    L-o         o   o   o     B   o
      |         |   +   |     |   |
      o         o   L   o     A   W
      |         |   |   x     |   |
      A         o-A-o o-o   X o-m-o
      |         x   | | |   | |
      B         K   o W-o o-o-o
      |             |     |   |
      o-m-o-X       o     m   o
        ~   |       |     |   |
        K   o       A     o-o-K
            |       |     |
            o-o     o     A
              |     |     |
              A     o     o
              |     |     |
              X-o-o-W-o-o-o
                    |   |
                    o-o-K`;
const REVERSE_TOP = 6;
const REVERSE_KIND = {
  o: "passage", m: "passage", A: "anchor", B: "beacon", K: "cache", L: "lore", S: "spring", W: "trial", X: "stitch",
};
const REVERSE_SPECIAL = {
  "2_10": {
    name: "Underweave lore",
    text: "Turn the cloth over and the pattern is still there, back to front. A stitch goes through from one side to the other: where the Face is a wall, the Reverse may be a road.",
  },
  "16_6": {
    name: "Underweave lore",
    text: "One weaver worked the Reverse blind, by touch alone, and left a test of it on the east wall. Follow the wall south past the light.",
  },
  "10_11": {
    name: "Knotwork lore",
    text: "Under the Heart the threads are knotted tight. A Key undoes most of them, but the three above this stone answer only to a Warden's seal. One stitch was dropped in here, by the south Knot, and never found.",
  },
  "10_18": {
    name: "The Underwarden", seal: "underweave",
    approaches: { north: ["r10_17"], west: ["r9_18"], east: ["r11_18"], south: ["r10_19"] },
  },
  // Hidden trials: they look like passages until you stand next to them.
  "17_11": {
    name: "The Blind Weave", hidden: true, charm: "signet",
    approaches: { north: ["r17_10"], south: ["r17_12"] },
  },
  "11_13": {
    name: "The Lost Stitch", hidden: true, charm: "picklock", eases: 1,
    approaches: { north: ["r11_12"], east: ["r12_13"] },
  },
};
function reverseRegion(c, r) {
  return c >= 8 && c <= 12 && r >= 5 && r <= 16 ? "knotwork" : "underweave";
}
// The Moth walks a ring in the Underweave's east, and is seen only in sight.
const MOTH_RING = ["13_13", "14_13", "15_13", "15_14", "15_15", "14_15", "13_15", "13_14"].map((c) => `r${c}`);

// Each node's region, by where it is: the Threshold under the Gate, the
// Heart in the middle, the Heddles to the west and the Floats to the east
// inside the Selvage ring, the Selvage everywhere else.
const SELVAGE_INSIDE = new Set(["2_11", "19_7", "18_13", "19_13"]);
function faceRegion(c, r) {
  if (c >= 7 && c <= 13 && r >= 1 && r <= 4) return "threshold";
  if (c >= 8 && c <= 12 && r >= 5 && r <= 16) return "heart";
  if (r >= 5 && r <= 16 && !SELVAGE_INSIDE.has(`${c}_${r}`)) {
    if (c >= 2 && c <= 7) return "heddles";
    if (c >= 13 && c <= 19) return "floats";
  }
  return "selvage";
}
const REGION_WORD = {
  threshold: "Threshold", selvage: "Selvage", heddles: "Heddles", floats: "Floats", underweave: "Underweave", knotwork: "Knotwork",
  heart: "Heart",
};
// Where cell c, r sits on the map: under the Hollow, centred on the Gate.
const FACE_AT = (c, r) => [round(-13 + c * 1.3), round(16.4 + r * 1.3)];
// The Unpicker walks the Selvage road under the Warden's yard, there and back.
const UNPICKER_ROAD = [8, 9, 10, 11, 12, 11, 10, 9].map((c) => `p${c}_20`);

// Parse a maze drawing into nodes, threads and floats.
export function parseMaze(text, { prefix = "p", kinds, special = {}, region, at, era = 3, top = 0, layer = null }) {
  const lines = text.replace(/^\n/, "").split("\n");
  const cell = (x, y) => lines[y]?.[x] ?? " ";
  // Cell c, r of the drawing (counted from its top row) is node <prefix>c_(r + top).
  const id = (c, r) => `${prefix}${c}_${r + top}`;
  const nodes = {};
  const threads = [];
  const floats = [];
  const isStop = (ch) => Boolean(kinds[ch]);
  for (let y = 0; y < lines.length; y += 2) {
    for (let x = 0; x < lines[y].length; x += 2) {
      const ch = cell(x, y);
      if (ch === " " || ch === "*") continue;
      if (!kinds[ch]) throw new Error(`maze: unknown node "${ch}" at ${x / 2},${y / 2}`);
      const c = x / 2;
      const r = y / 2 + top;
      const where = region(c, r);
      const kind = kinds[ch];
      const n = { era, region: where, kind, at: at(c, r), name: `${REGION_WORD[where] ?? where} ${kind}` };
      if (layer) n.layer = layer;
      if (ch === "m") n.motif = where;
      if (ch === "E") n.entry = true;
      nodes[id(c, y / 2)] = { ...n, ...special[`${c}_${r}`] };
    }
  }
  const PLAIN = { "-": "-", "|": "-", "~": "~", x: "*", "+": "%" };
  const SET = { 1: "1", 2: "2", 3: "3" };
  const FLOAT = { "=": 0, "!": 0, ">": [1, 0], "<": [-1, 0], v: [0, 1], "^": [0, -1] };
  for (let y = 0; y < lines.length; y += 2) {
    for (let x = 0; x < lines[y].length; x += 2) {
      if (!isStop(cell(x, y))) continue;
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const link = cell(x + dx, y + dy);
        if (SET[link]) {
          if (!isStop(cell(x + 2 * dx, y + 2 * dy))) throw new Error(`maze: link at ${x},${y} leads nowhere`);
          threads.push(`${id(x / 2, y / 2)}#${SET[link]}${id((x + 2 * dx) / 2, (y + 2 * dy) / 2)}`);
          continue;
        }
        if (PLAIN[link]) {
          if (!isStop(cell(x + 2 * dx, y + 2 * dy))) throw new Error(`maze: link at ${x},${y} leads nowhere`);
          threads.push(`${id(x / 2, y / 2)}${PLAIN[link]}${id((x + 2 * dx) / 2, (y + 2 * dy) / 2)}`);
          continue;
        }
        if (!(link in FLOAT)) continue;
        // Follow the float over its beads to the next stop.
        const beads = [];
        let flow = null;
        let [cx, cy] = [x, y];
        for (;;) {
          const l = cell(cx + dx, cy + dy);
          if (!(l in FLOAT)) throw new Error(`maze: float from ${x},${y} breaks off`);
          if (FLOAT[l]) {
            const f = FLOAT[l][0] + FLOAT[l][1] > 0 ? 1 : -1;
            if (flow !== null && flow !== f) throw new Error(`maze: float from ${x},${y} flows both ways`);
            flow = f;
          }
          cx += 2 * dx;
          cy += 2 * dy;
          if (cell(cx, cy) !== "*") break;
          beads.push(at(cx / 2, cy / 2));
        }
        if (!isStop(cell(cx, cy))) throw new Error(`maze: float from ${x},${y} ends on nothing`);
        const a = id(x / 2, y / 2);
        const b = id(cx / 2, cy / 2);
        // A tidal float flows a to b while the tide is out.
        floats.push(flow === -1 ? { a: b, b: a, beads: beads.reverse(), flow: true } : { a, b, beads, flow: flow === 1 });
      }
    }
  }
  return { nodes, threads, floats };
}

function buildPattern(nodes, threads, drifters) {
  const face = parseMaze(PATTERN_FACE, { kinds: FACE_KIND, special: FACE_SPECIAL, region: faceRegion, at: FACE_AT, layer: "face" });
  const back = parseMaze(PATTERN_REVERSE, {
    prefix: "r", kinds: REVERSE_KIND, special: REVERSE_SPECIAL, region: reverseRegion, at: FACE_AT, top: REVERSE_TOP, layer: "reverse",
  });
  for (const [id, n] of [...Object.entries(face.nodes), ...Object.entries(back.nodes)]) {
    if (nodes[id]) throw new Error(`loom: node ${id} is placed twice`);
    if (n.kind === "root") n.name = "Root";
    if (n.kind === "charm") n.name = "Charm";
    if (n.kind === "treadle") n.name = `Treadle ${n.treadle}`;
    if (n.kind === "stitch") n.name = n.layer === "face" ? "Stitch to the Reverse" : "Stitch to the Face";
    nodes[id] = n;
  }
  // Each stitch on the Face goes through to the one on the Reverse.
  const stitches = [];
  for (const id of Object.keys(back.nodes)) {
    if (back.nodes[id].kind !== "stitch") continue;
    const up = `p${id.slice(1)}`;
    if (face.nodes[up]?.kind !== "stitch") throw new Error(`loom: stitch ${id} has no stitch above it`);
    stitches.push(`${up}/${id}`);
  }
  for (const id of Object.keys(face.nodes)) {
    if (face.nodes[id].kind === "stitch" && !back.nodes[`r${id.slice(1)}`]) throw new Error(`loom: stitch ${id} has nothing under it`);
  }
  const entry = Object.keys(face.nodes).find((id) => face.nodes[id].entry);
  threads.push(`hP-${entry}`, ...face.threads, ...back.threads, ...stitches);
  drifters.push({ id: "dUnpicker", name: "Unpicker", route: UNPICKER_ROAD, phase: 0, cuts: true });
  drifters.push({ id: "dMoth", name: "Moth", route: MOTH_RING, phase: 0, hidden: true });
  return [...face.floats, ...back.floats];
}

export const LOOM = build();
