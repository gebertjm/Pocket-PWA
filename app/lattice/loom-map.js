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
// Threads: "a-b" plain; "a>b" a tide, flowing a to b while the tide is out
// and b to a while it is in; "a:exit-b" opens once trial a is cleared by that
// exit. A shuttle's spokes are threads too.

export const TIDE = 4; // the tide turns every 4 Beats
export const ERA_ONE_SLOTS = 1; // charms you can bring into one trial

export const CHARM_INFO = {
  ferryman: { name: "Ferryman", text: "Cross one current against its flow." },
  mason: { name: "Mason", text: "The first crumbling bridge you cross holds." },
  linchpin: { name: "Linchpin", text: "Once, turn a gear you stand on by one notch." },
  wind: { name: "Second wind", text: "Regain 4 HP anywhere, once." },
};

export const ROOT_INFO = {
  stillness: { name: "Stillness", text: "Holding costs no Thread." },
  wayfarer: { name: "Wayfarer", text: "Hold anywhere, not only at a waystone." },
  thrift: { name: "Thrift", text: "Weaving costs 1 less Thread (never below 1)." },
  tithe: { name: "Tithe", text: "+2 Thread for each Warden seal." },
};

export const COSTS = { lore: 1, cache: 0, charm: 3, root: 3, waystone: 2, shuttle: 1, gate: 0 };
export const CACHE_THREAD = 2;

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
  return { nodes, threads: threads.join(" ") };
}

export const LOOM = build();
