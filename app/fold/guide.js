// Fold: the guide. How a turn works, the parts, links, folding (with worked
// examples) and seeded runs. Pure data and one pure function: the examples
// are real networks, run and folded with the real rules when the guide is
// drawn, so what the guide shows is what the game does. A unit test checks
// each example's recipe against what its text says.
import { UNLOCKABLE, TOPOLOGY, TOPOLOGY_IDS, WONDERS, WONDER_IDS, BURST, WEAR, NEST_CLEAR, MOMENT_MAX } from "./content.js";
import { newRun, applyAction, execute, runTurn, foldPlan, fold, depthOf, topology } from "./sim.js";

// The board the examples are drawn on: every kind of source and terminal.
export const GUIDE_FEATURES = [
  { id: "spring", kind: "source", res: "cell", site: "s00", from: 1, name: "Spring" },
  { id: "spark", kind: "source", res: "charge", site: "s01", from: 1, name: "Spark" },
  { id: "quarry", kind: "source", res: "matter", site: "s02", from: 1, name: "Quarry" },
  { id: "forge", kind: "terminal", accepts: ["charge"], site: "s30", from: 1, name: "Forge" },
  { id: "clinic", kind: "terminal", accepts: ["cell"], site: "s31", from: 1, name: "Clinic" },
  { id: "beacon", kind: "terminal", accepts: ["signal"], site: "s32", from: 1, name: "Beacon" },
  { id: "engine", kind: "terminal", accepts: ["core"], site: "s33", from: 1, name: "Engine" },
];

// Worked examples of folding. `setup` builds the network (each action as
// its own change), the turn is run, then `fold` folds those sites (the
// first is where the invention goes). `expect` is the recipe the text
// promises; `then` is what to change after the fold, if anything.
export const EXAMPLES = {
  chain: {
    title: "A chain: Binder, then Tuner",
    supply: { spark: 1, quarry: 1 },
    setup: [["build", "s11", "binder"], ["build", "s21", "tuner"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s21"], ["link", "s21", "s32"]],
    fold: ["s21", "s11"],
    expect: "Charge + Matter → Signal",
    before: "The Binder takes a Charge and a Matter and makes a Cell; the Tuner turns that Cell into a Signal. The Signal reaches the Beacon in beat 3.",
    after: "Folded, the Cell between them is gone: the Signal Loom takes a Charge and a Matter and makes a Signal in one beat, so it reaches the Beacon in beat 2. The links from the Spark and the Quarry moved to it.",
  },
  partial: {
    title: "Only the work that joined",
    supply: { spark: 2, quarry: 2 },
    setup: [["build", "s11", "binder"], ["build", "s21", "tuner"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s21"], ["link", "s11", "s31"], ["link", "s21", "s32"]],
    fold: ["s21", "s11"],
    expect: "Charge + Matter → Signal",
    before: "The Binder works twice. Its first Cell goes to the Tuner and becomes a Signal; its second goes straight to the Clinic.",
    after: "The second Cell never met the Tuner, so it isn't in the recipe: the invention makes only Signals. Its link to the Clinic is still there, but a Signal sent to the Clinic is lost. Take that link away, or keep a Binder for the Clinic.",
  },
  branch: {
    title: "Two outputs",
    supply: { spring: 1, spark: 1 },
    setup: [["build", "s10", "splitter"], ["build", "s11", "binder"], ["build", "s21", "tuner"], ["link", "s00", "s10"], ["link", "s10", "s30"], ["filter", "s10", "s30", "charge"],
      ["link", "s10", "s11"], ["filter", "s10", "s11", "matter"], ["link", "s01", "s11"], ["link", "s11", "s21"], ["link", "s21", "s32"]],
    fold: ["s11", "s10", "s21"],
    expect: "Charge + Cell → Charge + Signal",
    before: "The Separator splits the Spring's Cell. Its Charge goes to the Forge; its Matter goes on to a Binder, which takes a Charge from the Spark, and a Tuner makes that Cell a Signal. Three parts in a row take three beats: the Signal is made in beat 3, too late to reach the Beacon.",
    after: "The recipe counts what came in from outside (the Spring's Cell and the Spark's Charge) and everything made that wasn't used inside (the Separator's Charge and the Tuner's Signal), whatever kind it is. The invention makes both at once and sends them down its links in turn; the filter on the Forge's link moved with it, so Charge goes to the Forge and the Signal to the Beacon, both in beat 2.",
  },
  join: {
    title: "Two inputs that must meet",
    needs: "synchronizer",
    supply: { spring: 2 },
    setup: [["build", "s11", "tuner"], ["build", "s12", "synchronizer"], ["link", "s00", "s11"], ["link", "s00", "s12"], ["link", "s11", "s12"],
      ["upgrade", "s11", "s12", "instant"], ["link", "s12", "s33"], ["upgrade", "s12", "s33", "insulated"]],
    fold: ["s12", "s11"],
    expect: "2 Cell → Core",
    before: "A Synchronizer needs a Cell and a Signal in the same beat. One Cell goes straight to it; the other goes through a Tuner, and the Instant link brings the Signal across in the same beat. The Core crosses the Insulated link to the Engine.",
    after: "Folded, the recipe is two Cells for a Core: the Signal was made and used inside. The Spring's two links became one Reinforced link, so both Cells arrive together. And an invention waits for everything it takes, even one folded from a Synchronizer: Cells that arrive a beat apart are no longer lost.",
  },
  nested: {
    title: "A fold inside a fold",
    needs: "synchronizer",
    supply: { spark: 2, quarry: 2 },
    first: { setup: [["build", "s11", "binder"], ["build", "s21", "tuner"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s21"], ["link", "s21", "s32"]], fold: ["s11", "s21"] },
    setup: [["unlink", "s11", "s32"], ["build", "s12", "binder"], ["build", "s22", "synchronizer"], ["link", "s01", "s12"], ["link", "s02", "s12"],
      ["link", "s11", "s22"], ["link", "s12", "s22"], ["link", "s22", "s33"], ["upgrade", "s22", "s33", "insulated"]],
    fold: ["s22", "s11", "s12"],
    expect: "2 Charge + 2 Matter → Core",
    before: "A Signal Loom (folded from a Binder and a Tuner) and a Binder feed a Synchronizer. Both take one beat, so the Signal and the Cell arrive together.",
    after: "Fold the Loom, the Binder and the Synchronizer, and the Core Crucible holds an invention: it is two folds deep. Its recipe goes all the way back to the sources. Two pairs of links became one each, so both are Reinforced.",
  },
};

// Examples of the four shapes (topology). Each is run twice with the real
// rules: as it is, and with that shape not yet unlocked, so the guide can
// show what the shape changed. `goals` are the turn's goals, if any.
export const SHAPES = {
  triad: {
    title: "A Triad shares what waits",
    supply: { spark: 2, quarry: 2 },
    setup: [["build", "s11", "binder"], ["build", "s12", "tuner"], ["build", "s21", "splitter"], ["link", "s01", "s11"], ["link", "s02", "s12"],
      ["link", "s11", "s12"], ["link", "s12", "s21"], ["link", "s11", "s21"], ["link", "s12", "s32"], ["first", "s12", "s32"]],
    text: "The Spark feeds the Binder, but the Quarry's Matter goes to the Tuner, which can't use it. A Binder, a Tuner and a Separator, each linked to the other two, make a Triad: the Binder takes the Matter waiting in the Tuner, makes Cells, and the Tuner turns one into a Signal for the Beacon in beat 3.",
    without: "Without the Triad the Binder never gets its Matter, and nothing reaches the Beacon.",
  },
  circuit: {
    title: "A Circuit keeps what's left",
    supply: { spark: 3, quarry: 3 },
    setup: [["build", "s11", "binder"], ["build", "s12", "splitter"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s12"], ["upgrade", "s11", "s12", "twoway"]],
    text: "A Binder and a Separator joined by a Two-way link: Cells go one way, the Charge and Matter split from them come back. That closed loop, with two parts that make things, is a Circuit. What's still inside them when the turn ends stays for the next turn, up to two each.",
    without: "Without the Circuit, whatever is left inside them at the end of the turn is lost.",
  },
  nexus: {
    title: "A Nexus works twice",
    needs: "synchronizer",
    supply: { spring: 6, spark: 2, quarry: 2 },
    setup: [["build", "s11", "binder"], ["build", "s12", "binder"], ["build", "s21", "tuner"], ["build", "s23", "tuner"], ["build", "s22", "synchronizer"],
      ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s01", "s12"], ["link", "s02", "s12"],
      ["link", "s11", "s21"], ["link", "s12", "s23"], ["link", "s21", "s22"], ["link", "s23", "s22"],
      ["upgrade", "s11", "s21", "instant"], ["upgrade", "s12", "s23", "instant"],
      ["link", "s00", "s22"], ["upgrade", "s00", "s22", "reinforced"], ["link", "s22", "s33"], ["upgrade", "s22", "s33", "insulated"]],
    text: "The Synchronizer's Signals come from the Spark and the Quarry (through Binders and Tuners), its Cells from the Spring. When its work first draws on all three kinds of source, in beat 2, it becomes a Nexus: from then on it works twice a beat and its links carry two. Two Cores reach the Engine in beat 3.",
    without: "Without the Nexus it works once a beat, and one Core reaches the Engine.",
  },
  bridge: {
    title: "A Bridge joins two networks",
    supply: { spring: 4, spark: 3, quarry: 2 },
    setup: [["build", "s11", "binder"], ["build", "s21", "tuner"],
      ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s01", "s30"], ["link", "s11", "s21"],
      ["link", "s00", "s31"], ["link", "s00", "s21"], ["link", "s21", "s32"]],
    text: "Two networks: the Spring feeding the Clinic, and the Spark and the Quarry feeding the Forge and a Binder. The Tuner is fed Cells by both, and it is all that joins them, so it is a Bridge: it works twice a beat all turn, and its links carry two. Three Signals reach the Beacon.",
    without: "Without the Bridge the Tuner works once a beat, and two Signals reach the Beacon.",
  },
  redundancy: {
    title: "Redundancy shields a goal",
    supply: { spring: 1, spark: 1, quarry: 1 },
    goals: [{ at: "clinic", res: "cell", n: 3, by: 3, must: true, reward: 2 }],
    setup: [["build", "s11", "binder"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s31"], ["link", "s00", "s31"]],
    text: "The Clinic must have three Cells, but only two come: one straight from the Spring, one a Binder makes from the Spark's Charge and the Quarry's Matter. Those two routes share no source and no part, so the Clinic is Redundant, and the missed must-goal costs no Stability.",
    without: "Without Redundancy the miss costs a point of Stability.",
  },
};

// The guide's sections. Text may use **bold**. Blocks: p, h (a subhead),
// list, steps (numbered), table { head, rows }, example (a key of EXAMPLES),
// shape (a key of SHAPES).
export const GUIDE = [
  {
    id: "turn",
    title: "How a turn works",
    blocks: [
      { p: "Each turn asks for **goals**: resources delivered to terminals within **three beats**. Build and wire the network, check the preview, then run the turn." },
      { h: "A beat, step by step" },
      { steps: [
        "Every source and part sends what it has ready: one token down each of its links, taking its links in turn.",
        "The tokens cross and arrive at the end of the beat. A terminal takes what it accepts; anything else sent to it is lost.",
        "Every part that has all its inputs works once. What it makes is ready to leave next beat.",
      ] },
      { p: "So a Binder fed by the sources works in beat 1, and its Cell reaches a terminal in beat 2. Whatever is still in the network after beat 3 is lost, except what a Reservoir or a Capacitive link keeps. Instant links and Catalysts bend these steps: see Links." },
      { p: "The **preview** is exact: tap Start or a beat to see where every token is, or ▶ to watch it. What you see is what Run turn will do." },
      { h: "What a turn lets you do" },
      { list: [
        "**One change:** build a part, fold, install an invention, or Expand. Undo takes it back until you run the turn.",
        "**One link upgrade**, on top of the change (in seeded runs, once upgrades arrive).",
        "**Overtime:** once you've made the change, buy **one more** change, once a turn. It costs ◆6 the first time in a run, and ◆3 more each time after (◆9, ◆12…).",
        "**Deepen** a source (on its sheet): it gives **one more every turn** for the rest of the run. It is the turn's change, costs ◆8 the first time and ◆6 more each time after, and a source can be Deepened twice. A Drought still dries it.",
        "**Study ahead** (on the turn sheet): have a part, upgrade or shape this run brings later, **now**, for ◆2 for each turn early. It isn't your change.",
        "**Free, as often as you like:** links, Relays, filters, Send first, a link's start beat, Reverse, naming inventions, and taking parts down (which gives nothing back).",
        "**Moving** a part costs ◆1 each time, and isn't the change.",
      ] },
      { h: "Moving a part" },
      { p: "Tap a part, then **Move** (◆1), then an empty site. Everything about it goes with it: its links, their upgrades and filters, the order it sends in, what it holds, a Catalyst's Signal, and the work it did last turn, so it can still be folded. Where a part stands changes nothing it does, except which parts are next to a Catalyst. Fixtures can't be moved, and nothing can stand where a fixture will arrive." },
      { h: "Insight and Stability" },
      { p: "Met goals pay **Insight** (◆); parts, folds, installs, Expand and upgrades cost it. Missing a goal marked **must** costs a point of **Stability**, and at none the network fails. Optional goals only pay." },
      { p: "Insight usually piles up faster than one change a turn can spend it, so the change is the tighter limit. A fold is how one change does more: it turns several parts into one, which works faster and frees their slots. **Overtime** is how Insight buys time: dear, and dearer each time, so save it for a turn where a second change matters. **Deepen** is how it buys supply, and **Study** how it buys parts early." },
    ],
  },
  {
    id: "parts",
    title: "Parts",
    blocks: [
      { table: { head: ["Part", "Cost", "Takes → makes", "Notes"], rows: [
        ["Binder", "◆1", "Charge + Matter → Cell", ""],
        ["Tuner", "◆1", "Cell → Signal", ""],
        ["Separator", "◆1", "Cell → Charge + Matter", "Two outputs: filter its links."],
        ["Synchronizer", "◆2", "Cell + Signal → Core", "Both in the same beat. What it can't join is lost at the end of each beat."],
        ["Catalyst", "◆2", "Signal → (kept)", "Keeps the first Signal it gets for good; anything else sent to it is lost. Then the parts next to it work twice a beat, and their links carry two."],
        ["Press", "◆2", "2 Matter + Steam → Alloy", "Steamworks jobs only. The Steam must arrive in the beat it works; only Reinforced links carry Alloy, one a beat."],
        ["Lens Grinder", "◆2", "any → the same, Fine", "Lantern Row jobs only. Passes one a beat, ground Fine: a Fine delivery counts twice. Can't be folded."],
        ["Lantern", "◆1", "—", "Undercroft jobs only. Lights the fog two sites round, for good. Takes no links."],
        ["Sentry", "◆1", "—", "Undercroft jobs only. Mites won't come next to it. Takes no links."],
        ["Echo", "◆2", "passes one a beat", "Belltower jobs only. Next turn, in the same beat, it sends a plain copy of what it passed, as well. Can't be folded."],
        ["Reservoir", "◆1", "passes one a beat", "Up to 2 tokens left inside at the end of a turn are kept for the next."],
        ["Relay", "free", "passes one a beat", "Not a change, and takes no slot."],
        ["Invention", "◆1 to install", "its recipe", "Works in one beat. See Folding."],
      ] } },
      { list: [
        "A part waits until it has **all** its inputs. What arrives early waits inside (except in a Synchronizer).",
        "A part works **once a beat**, however much is waiting (twice next to a Catalyst that holds a Signal).",
        "Parts take **slots**: six to start. **Expand** adds one for ◆3, then ◆5, then ◆7, up to nine. Relays take none, and folding frees slots.",
        "Each part has **four ports**, for links in and out together.",
      ] },
    ],
  },
  {
    id: "links",
    title: "Links",
    blocks: [
      { list: [
        "To link, tap a part or source, then **Link from here**, then where it goes. A link carries **one token a beat**, one way.",
        "A part with several links out sends down them **in turn**, one each, starting with the first; the numbers on the links show the order. **Send first** moves a link to the front.",
        "A **filter** lets only one resource through. A token that no link will carry waits inside, and is lost at the end of the turn.",
        "**Starts** holds a link back: set it to beat 2 or 3 and it carries nothing until then, so what would have gone down it goes down the others first (a small b2 or b3 marks it). A source with one Cell to spare and two links can feed the line that needs it early, and the other later.",
        "**Reverse** turns a link round. Tap a link to filter, reorder, hold back, reverse, upgrade or remove it.",
      ] },
      { h: "Upgrades" },
      { p: "In seeded runs, upgrades arrive turn by turn (the turn's text says when). One link a turn, besides your change; a link has one upgrade at a time." },
      { table: { head: ["Upgrade", "Cost", "What it does"], rows: [
        ["Reinforced", "◆2", "Carries two tokens a beat. Drawn as two strands."],
        ["Two-way", "◆1", "Carries a token each way every beat. Only between two parts."],
        ["Insulated", "◆1", "Carries Cores, which no other link will, and carries through a Storm. Drawn with a sheath."],
        ["Capacitive", "◆2", "Up to two tokens still waiting to cross when the turn ends are kept, and cross first next turn."],
        ["Instant", "◆3", "Tokens cross at once, so the part at the far end can work on them in the same beat. Drawn dotted."],
      ] } },
    ],
  },
  {
    id: "folding",
    title: "Folding",
    blocks: [
      { p: "Folding turns parts that worked together into one **invention**. It does the same work in **one beat**, takes **one slot**, and is written in the Journal for good. Tap it and **Rename** to give it a name of your own; the Journal keeps it, and you can rename it there too." },
      { h: "How to fold" },
      { steps: [
        "Run a turn with the parts working together.",
        "On the next turn, tap **Fold…** on the turn sheet, then tap the parts. The first you tap is where the invention will sit.",
        "The sheet shows the recipe before you commit. A fold costs ◆1 for each part that works (Relays are free), and it is the turn's change.",
      ] },
      { h: "What can be folded" },
      { list: [
        "Binders, Tuners, Separators, Synchronizers, Relays and inventions. Not Reservoirs or Catalysts.",
        "The parts must be **linked to each other**, and at least two of them must work, not only pass tokens on.",
        "Each must have **worked last turn**, and all of them in **one reaction**.",
      ] },
      { h: "How the recipe is worked out" },
      { p: "A **reaction** is a chain of work from last turn: each piece of work joined to the work that made what it used. The fold keeps exactly one reaction: the first that every part you chose took part in. Then:" },
      { list: [
        "**It takes** everything the reaction took in from outside: from sources, or from parts you didn't choose.",
        "**It makes** everything the reaction made and didn't use itself, wherever that went, of every kind.",
        "What passed **between** the parts is gone: the invention goes straight from what it takes to what it makes.",
        "Work that wasn't joined to the reaction isn't in the recipe, even if the same part did it.",
      ] },
      { p: "Nothing is ever made from nothing: a recipe holds as much Charge and Matter on each side." },
      { example: "chain" },
      { example: "partial" },
      { example: "branch" },
      { example: "join" },
      { example: "nested" },
      { h: "What happens to links" },
      { list: [
        "Links between the folded parts go.",
        "Links from outside move to the invention, with their filters and upgrades.",
        "Two links that become one, the same way round, become **one Reinforced link**, so the invention keeps the flow its parts had (unless the first had another upgrade).",
        "A link that would run back the other way between the same two places, or that would need a fifth port, is dropped. The hint says how many went.",
        "A Two-way link that would end at a source or terminal becomes a plain link.",
      ] },
      { h: "Using an invention" },
      { list: [
        "It works once it has everything it takes. What arrives early waits inside, even in an invention folded from a Synchronizer.",
        "It makes everything at once, and its outputs leave down its links in turn, one per link per beat. Give an invention with two kinds of output a link for each, with filters.",
        "**Install** it again on an empty site for ◆1 (a change). The same parts making the same recipe give the same invention.",
        "An invention folded from an invention is **two folds deep**. Seeded runs sometimes ask for one, for a bonus.",
      ] },
      { h: "When a fold is refused" },
      { table: { head: ["The sheet says", "Why"], rows: [
        ["The … did nothing last turn.", "That part didn't work. Scrub the preview to see why: it may be missing an input."],
        ["These parts never worked together in one reaction.", "They worked, but not on the same tokens. Link them so one feeds the other, run a turn, and try again."],
        ["The parts must be linked to each other.", "Every part must connect, by some path, to the others you chose."],
        ["At least two of them must do work.", "Relays only pass tokens on; choose a second part that works."],
      ] } },
    ],
  },
  {
    id: "shapes",
    title: "Shapes in the network",
    blocks: [
      { p: "In seeded runs, some ways of linking parts do more than the parts alone. These **shapes** come from what is linked to what, never from where the parts stand: move a part and its shapes go with it. Each unlocks partway through a run (a greyed note says when), and a turn may ask for one, for a bonus." },
      { table: { head: ["Shape", "What makes one", "What it does"], rows: [
        [TOPOLOGY.triad.name, "Three different parts that make things (inventions count, each as its own), each linked to the other two, either way round.", "Each works on what waits inside any of the three."],
        [TOPOLOGY.circuit.name, "Parts in a closed loop, each reaching the others and back, with two or more that make things. A Two-way link between two of them is the smallest. Relays can close the loop.", "What's left inside its parts that make things when the turn ends stays, up to two each."],
        [TOPOLOGY.nexus.name, "A part whose work draws on a Charge source, a Matter source and a Cell source at once (through any parts on the way).", "From then on that turn it works twice a beat, and its links carry two."],
        [TOPOLOGY.redundancy.name, "A terminal two deliveries reach by routes that share no source and no part.", "A must-goal there that falls short costs no Stability."],
        [TOPOLOGY.bridge.name, "A part that makes things, fed by two networks that it alone joins: take it away and they fall apart, each with a source and a terminal of its own.", "It works twice a beat all turn, and its links carry two."],
      ] } },
      { p: "The board shows them as they happen: a soft band under a Circuit's links (↻ on its parts), a dotted one under a Triad's (△), a dotted ring round a Nexus, a ⇋ on a Bridge, and a shield on a Redundant terminal once the preview reaches the last beat." },
      { p: "A Circuit can also be **folded**: fold parts while they form one Circuit and the invention keeps the loop's gift, up to two leftovers, wherever you install it (the Journal marks it ↻)." },
      { shape: "triad" },
      { shape: "circuit" },
      { shape: "nexus" },
      { shape: "redundancy" },
      { shape: "bridge" },
    ],
  },
  {
    id: "wonders",
    title: "Wonders",
    blocks: [
      { p: "Some inventions are **Wonders**. A fold earns one by how it was made, using a shape or a link's gift on purpose. The invention keeps the title, with its mark, on the board and in the Journal, and the Journal shows them all, found or not. A Wonder is a title, not a power: the invention works as it did." },
      { table: { head: ["Wonder", "How to fold one"], rows: WONDER_IDS.map((w) => [`${WONDERS[w].mark} ${WONDERS[w].name}`, WONDERS[w].how]) } },
      { p: "An invention you already know can earn a Wonder later: fold the same parts the Wonder's way, and its Journal entry gains the title." },
    ],
  },
  {
    id: "steam",
    title: "Steam, Pressure and Alloy",
    blocks: [
      { p: "The campaign's second district, **the Steamworks**, runs on Steam. It plays by the same rules as everything else, with three more." },
      { list: [
        "**Steam won't wait.** A Boiler gives Steam like any source, but Steam that a part can't use in the beat it arrives is lost, and so is Steam left in a part at the end of a beat. It can't be kept in a Reservoir or a Capacitive link. A Relay holds a token for a beat, so Steam through one is lost; across an Instant link, it arrives in time.",
        `**Steam won't be ignored.** Steam still in a Boiler at the end of a turn adds to its **Pressure**, one for each; a turn it ends empty lets one off. The gauge beside the Boiler shows it, and the dashed pips what this turn will add. At ${BURST} it **bursts**: −1 Stability, the gauge back to nothing, and the Boiler is cold for the next turn. Link it to more, or send Steam somewhere it will simply be lost.`,
        "**The Press** (Steamworks jobs only) makes **Alloy** from two Matter and a Steam, so the Steam has to arrive in the beat it works: make its link wait, or put it first.",
        "**Alloy is heavy.** Only a Reinforced link carries it, and only one a beat (a light token can go with it).",
      ] },
      { p: "Some Steamworks jobs have **no Relays** at all, and some start with the gauge already up." },
    ],
  },
  {
    id: "lantern",
    title: "Fine, Night and Wear",
    blocks: [
      { p: "The campaign's third district, **Lantern Row**, is played on a wider board, five sites across. It adds three things." },
      { list: [
        "**Fine work.** A **Lens Grinder** (Lantern Row jobs only) passes one token a beat and grinds it **Fine**: it glints. A Fine delivery counts twice toward goals and order books, and a stall pays twice for it. A Fine token stays Fine through Relays, Reservoirs and other Lens Grinders, but anything a recipe part makes from it is plain, and nothing stays Fine overnight. Some goals ask for Fine deliveries only. A Lens Grinder can't be folded.",
        "**Day and night.** Some turns are **nights**: the board darkens and the turn says so. A **Lamp** (a terminal with a moon) takes only at night; by day its links carry nothing, and what's sent waits where it is. A **Skylight** (a source with a sun) gives only by day. Make by day, keep it in a Reservoir or a Circuit, and light the Lamps at night.",
        `**Wear and Oil.** In some jobs parts wear: each time a recipe part, a Lens Grinder or an invention works, it gains a point of **Wear**, shown by the bar above it. At ${WEAR} it **seizes** and does nothing (an invention is well made, and lasts to ${WEAR * 2}). **Oil** from an Oil source, reaching a part that wears, takes its Wear back to nothing; it crosses Relays. A part keeps its Wear when it moves; a new invention starts fresh.`,
      ] },
    ],
  },
  {
    id: "undercroft",
    title: "Fog, Mites and Decks",
    blocks: [
      { p: "The campaign's fourth district, **the Undercroft**, is below the city, five sites across and in the dark. It adds three things." },
      { list: [
        "**Fog.** In a foggy job you see only some of the board: sites in the fog show a wisp, and you can't build on them or link to them. A site is **found** once you build or link next to it, and what's found stays found. A **Lantern** (Undercroft jobs only, ◆1) lights every site within two of it. It takes a slot and no links. Some fixtures are hidden in the fog until you find them.",
        `**Mites.** Some turns send **Mites**: each walks from site to next-door site, drawn as a dotted red trail with its Mite where it stops, and next turn's walks drawn faintly. A link a Mite's walk crosses is **chewed** and carries nothing all turn, unless it's **Insulated**; a link that only ends where a Mite walks is safe. Where parts wear, a Mite adds Wear to every part on its walk. Mites won't come next to a **Sentry** (Undercroft jobs only, ◆1, a slot, no links): a walk stops before it. Many come out of a **Nest**: ${NEST_CLEAR} Oil delivered to a Nest, over the job, clears it.`,
        "**Two decks.** Some jobs have a lower deck under the upper one; the buttons over the board switch between them. The slots are the same slots on either deck, and a link can't join the two: send it down a **Shaft**. What reaches a Shaft's mouth comes out of its foot, on the other deck, a beat later, ready to send on. Steam is lost in a Shaft, and a Circuit can run through one.",
      ] },
    ],
  },
  {
    id: "belltower",
    title: "Chimes, Moments and Echoes",
    blocks: [
      { p: "The campaign's last district, **the Belltower**, is played on a square board, five sites by five. It adds three things, and a fifth Wonder." },
      { list: [
        "**The fourth beat.** Some turns **chime**: they run four beats, not three, and the beat bar shows the fourth in bronze. A token can travel further, a part can work once more, and some goals ask for a delivery **on beat 4** exactly. The forecast says which turns chime.",
        `**Moments and Rewind.** An **Escapement** gives **Moments**; a Moment delivered to the **Chronometer** is kept there, up to ${MOMENT_MAX}. A kept Moment buys a **Rewind**: back to the start of the turn before, to play it again (a Moment that turn delivered can pay for it). Only one turn back, and once; a failed job can be rewound, a finished one can't.`,
        "**Echoes.** An **Echo** (Belltower jobs only, ◆2) passes one token a beat and remembers it. Next turn, in the same beat, it sends a plain copy of what it passed, as well as whatever it passes then: a turn's work, heard twice. The mark on an Echo counts the copies it will send. Copies are never Fine, and an Echo can't be folded. Two Echoes linked back to each other make an **echo loop**.",
        `**The Heartspring** ${WONDERS.heart.mark}, the fifth Wonder, is the Belltower's own: fold an invention that holds all four Wonders at once, in itself or in the inventions folded into it. Only the last Grand Work asks for it.`,
      ] },
    ],
  },
  {
    id: "runs",
    title: "Seeded runs",
    blocks: [
      { p: "**New run** makes a run of 12 to 20 turns from a six-letter seed. The same seed always makes the same run, so **Play seed** or **Play again** plays it once more." },
      { p: "**Today's run**, on the home view, is a seed made from the date: the same for everyone that day, with no connection needed. Your first finish is the day's result, and winning days in a row makes a streak." },
      { list: [
        "The turn sheet **forecasts** two turns: the next in full, the one after in outline.",
        "**Events** change a turn: Drought (a source gives nothing), Surge (two more), Rush (a goal by beat 2), Windfall (+◆2), Respite (Stability back) and Lull (nothing must be met, and every goal pays one more).",
        "Later in a run the world pushes back. A **Fault** knocks out one site for a turn: its part does nothing and its links carry nothing, so Move the part (◆1) or go round. A **Storm** over a source or terminal lets only Insulated links to it carry anything. A **Boom** makes something wanted at one terminal: everything of it delivered there pays ◆4. All three are forecast a turn ahead, and the board marks a Fault's site and a Storm's fixture.",
        "New sources and terminals arrive as the run goes on, and so do the **Synchronizer**, the **Catalyst**, link **upgrades** and the four **shapes**. A greyed button or note says when each comes.",
        "Halfway through, a terminal for **Cores** opens. Cores cross only Insulated links.",
        "Some turns ask you to **fold an invention that holds an invention**, for a bonus.",
        "Some ask for **two products in the same beat**, anywhere they're taken: time the two lines together. Others ask you to **keep a delivery up three turns running**: it pays ◆3 on the third, but only if you met it on all three (the tag shows keep 1/3, keep 2/3).",
        "The last turn is the **Grand Work**: most of what your network can make, all at once. In a run of 15 turns or more it takes the last two turns, and the first asks for a little less.",
      ] },
    ],
  },
];

export const GUIDE_IDS = GUIDE.map((s) => s.id);

const NO_SHAPES = UNLOCKABLE.filter((k) => !TOPOLOGY_IDS.includes(k));

// Play a shape example: its network with every unlock, and without the
// shapes. Returns the states, their traces and the turn's results.
export function runShape(ex) {
  const make = (keys) => {
    const plan = guidePlan(ex.supply, keys);
    if (ex.goals) plan.turns[0].goals = ex.goals.map((g) => ({ ...g }));
    return apply({ ...newRun(plan), insight: 30, slots: 9 }, ex.setup);
  };
  const st = make(UNLOCKABLE);
  const plain = make(NO_SHAPES);
  const r = runTurn(st);
  const p = runTurn(plain);
  return { st, plain, topo: topology(st), trace: r.trace, plainTrace: p.trace, result: r, plainResult: p };
}

// The examples' plan: three turns of the same supply on the guide's board,
// with everything unlocked.
function guidePlan(supply, keys = UNLOCKABLE) {
  return {
    kind: "seeded", seed: 0, features: GUIDE_FEATURES,
    unlocks: Object.fromEntries(keys.map((k) => [k, 1])),
    turns: [1, 2, 3].map((i) => ({ name: `Turn ${i}`, text: "", supply: { ...supply }, goals: [] })),
  };
}

function apply(st, actions) {
  for (const a of actions) {
    st = applyAction(st, a);
    st.acted = false;
    st.upgraded = false;
  }
  return st;
}

// Play an example: the network before the fold (as it ran) and after it.
export function runExample(ex) {
  let st = { ...newRun(guidePlan(ex.supply)), insight: 30, slots: 9 };
  if (ex.first) {
    st = runTurn(apply(st, ex.first.setup)).state;
    st = { ...fold(st, ex.first.fold).state, acted: false };
  }
  const before = apply(st, ex.setup);
  const ran = runTurn(before).state;
  const plan = foldPlan(ran, ex.fold);
  if (!plan.ok) return { ok: false, reason: plan.reason, before, beforeTrace: execute(before) };
  const done = fold(ran, ex.fold);
  const after = apply({ ...done.state, acted: false }, ex.then || []);
  return {
    ok: true, before, after, recipe: plan.recipe, cost: plan.cost, invention: done.invention,
    depth: depthOf(after, done.invention), merged: done.merged, dropped: done.dropped,
    beforeTrace: execute(before), afterTrace: execute(after),
  };
}
