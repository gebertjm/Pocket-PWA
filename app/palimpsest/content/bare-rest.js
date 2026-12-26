// SPOILERS. Bare Ground's other three buildings, in the order they're taken down.
// What each part of one is for is in content/bare.js.

const needs = (...kinds) => ({ needs: kinds });
const gone = (plate) => ({ when: { not: { stands: plate } } });
const LIGHT = "Light comes in by a window onto open ground, and spills through a door into the next room, but no further.";

// The same three wheels on the same chain. All three are to be shut, but never all at
// once, and never the main while the draw is open.
const WHEELS = [["left", "Draw", 0b110], ["middle", "Prime", 0b111], ["right", "Main", 0b011]];
const wheels = (n) => n.toString(2).padStart(3, "0");
const turned = (n, on, bits) => {
  const [from, to] = [wheels(n), wheels(n ^ bits)];
  if ((to[0] === "1" && to[2] === "0") || (from === "111" && to === "000")) return { from, on, say: "There's nowhere for the water to go. The chain jumps out of your hand, and the wheels run back." };
  return { from, on, to, say: to !== "000" ? "The chain goes round. The pump changes its mind about something, and carries on." : "The last wheel goes home. Under the floor something coughs, and settles, and a long way down the well closes over." };
};

const ANNEXE = {
  id: "1941-annexe", name: "The Annexe", short: "The Annexe", weather: 42,
  rules: [LIGHT],
  letter: {
    title: "A letter from Miss Pell",
    lines: [
      "To the Surveyor.",
      "You've left the house tidy, I hear. Now mine.",
      "The pump never minded who turned it, and it won't stop for asking. The cress is ready. There's a sheet on the line that I hung up myself and never went back for.",
      "Mind the moth.",
      "Nan Pell",
    ],
  },
  jobs: {
    loft: { ...needs("aired", "dry"), say: "There's one sheet left on the line. It has to be dry before anybody folds it, and that takes moving air and no water in the wall." },
    vat: { ...needs("dry"), say: "The vat has to go out empty. It fills itself again for as long as there's water behind that wall." },
    glasshouse: { ...needs("wet"), say: "The cress comes up with its roots on, or not at all. Only wet earth lets go of it." },
    "crossing-gate": { ...needs("lit"), say: "Somebody's height is pencilled on this wall, once a year. It has to be copied down, and there's no lamp, so it wants daylight." },
    "crossing-end": { ...needs("dark"), say: "There's a moth on the ceiling. It won't leave until it's dark." },
  },
  machine: {
    id: "pump", room: "pump", name: "The pump", say: "The pump has to be shut down before the room can go.",
    does: "Shut it down", leave: "Leave it running", left: "You let the wheels run back, and leave it going.",
    card: [
      "To shut her.",
      "The same chain, and the wheels go as they always went.",
      "Not all three together. Water doesn't stop because you'd like it to.",
      "And never the main shut with the draw open, or it has nowhere to go but up.",
      "All three shut, and you'll hear the well go back to sleep.",
    ],
    start: "111", end: "000", look: "wheels",
    panel: WHEELS.map(([on, name], i) => ({ on, name, down: [1, 2, 3, 4, 5, 6, 7].map(wheels).filter((s) => s[i] === "1") })),
    steps: WHEELS.flatMap(([on, , bits]) => [1, 2, 3, 4, 5, 6, 7].map((n) => turned(n, on, bits))),
  },
  found: {
    "crossing-gate": "The heights go up the wall as far as a tall child's, and stop. Nobody has said whose.",
    "crossing-middle": "Wet footprints. They go one way, and they've dried.",
    "crossing-end": "The moth goes round your head twice, and off over the field.",
    "passage-annexe": "There was never a door on the west. Somebody has worn the plaster smooth, looking for it.",
    pump: "It's quiet under your feet. You hadn't known that it wasn't.",
    glasshouse: "The panes come away one by one, each with a different piece of the sky.",
    loft: "The sheet folds in four without a crack. It has nothing on it at all.",
    fan: "The air stands about where it was, not sure who to follow.",
    size: "The steam has left the ceiling the colour of toast.",
    rags: "The last sack isn't rags. It rattles. There's a tin in it, and a card in the tin.",
    infirmary: "Under one of the beds is a bowl of broth, with a saucer on it to keep it warm.",
    model: "The little house comes to pieces in your hands. Inside its Model Room there's a speck you'd need a glass for.",
    listening: "With the walls gone, you can hear everything it was built to keep out. It's birds.",
    vat: "It tips, and there's a ring on the floor where it stood, as round as a clock.",
  },
  hidden: {
    room: "rags", name: "Miss Pell's tin",
    lines: [
      "Buttons.",
      "One off every coat that ever came in the sack. A shirt doesn't mind what it turns into, but a button likes to stay a button.",
      "Horn: the Doctor's. Brass, with ink on it: Mr Wray's, left cuff. Two alike: Mr Hale's, and he never noticed. Bone: Dr Ellery's. The big one is off Fenn's greatcoat, and he did.",
      "I've kept them for when there's a coat to put them on.",
      "N.P.",
    ],
  },
  down: "Grass, and a grating with a long way down under it. Miss Pell has taken the sack.",
  cards: {
    size: {
      name: "The size", room: 5, look: "row", as: "As it goes in",
      note: "I've had this in my head for thirty years. If I write it out they'll follow it, and if they follow it they won't think. Give them five things to think about. N.P.",
      lines: [
        { id: "before", text: "The skins are in before the soap.", so: { before: ["skins", "soap"] } },
        { id: "end", text: "Alum is either the first thing in or the last.", so: { end: "alum" } },
        { id: "skins", text: "The skins are neither first nor last.", so: { not: { end: "skins" } } },
        { id: "vinegar", text: "The vinegar is neither first nor last.", so: { not: { end: "vinegar" } } },
        { id: "sharp", text: "Vinegar and alum go in one straight after the other.", so: { next: ["vinegar", "alum"] } },
        { id: "wet", text: "Skins and water go in one straight after the other.", so: { next: ["skins", "water"] } },
        { id: "between", text: "The soap goes in somewhere between the water and the alum.", so: { amid: ["soap", "water", "alum"] } },
        { id: "water", text: "The water is in before the vinegar.", so: { before: ["water", "vinegar"] } },
        { id: "never", text: "Something always goes in between the skins and the vinegar.", so: { not: { next: ["skins", "vinegar"] } } },
      ],
    },
    // Five places: four rooms of this building, and off the model altogether. `at`
    // names some of them by number, and `west` has how far east each stands. A test
    // keeps them to the plates.
    model: {
      name: "The model", room: 5, look: "rooms", as: "As they were", places: ["gatehouse", "infirmary", "size", "vat"], away: "Away",
      note: "One figure to a room, as they were that night, and one put by. I'd sooner not be asked. Five lines. M.E.",
      lines: [
        { id: "doctors", text: "Just one of the two doctors has a window.", so: { one: [{ at: ["sarr", 1, 2] }, { at: ["ellery", 1, 2] }] } },
        { id: "nights", text: "The room Dr Ellery is in has only one door.", so: { at: ["ellery", 1, 3] } },
        { id: "fenn", text: "Fenn isn't in a room with only one door.", so: { not: { at: ["fenn", 1, 3] } } },
        { id: "pell", text: "Miss Pell isn't in a room with only one door.", so: { not: { at: ["pell", 1, 3] } } },
        { id: "steam", text: "Miss Pell has a window.", so: { at: ["pell", 1, 2] } },
        { id: "window", text: "Dr Ellery has a window.", so: { at: ["ellery", 1, 2] } },
        { id: "in", text: "Fenn isn't away.", so: { not: { at: ["fenn", 4] } } },
        { id: "both", text: "Fenn and Mr Wray aren't both here.", so: { one: [{ at: ["fenn", 4] }, { at: ["wray", 4] }] } },
        { id: "west", text: "Fenn is further west than Miss Pell.", so: { west: ["fenn", "pell", [0, 4, 2, 1]] } },
      ],
    },
  },
};

const HOUSE_1937 = {
  id: "1937", name: "The house of 1937", short: "1937", weather: 64, alone: true,
  rules: ["Here some rooms wait for another. One with a house in its ring goes while the other still stands. One with the house struck through goes once the other has gone.", LIGHT],
  letter: {
    title: "A letter from Dr Sarr",
    lines: [
      "To the Surveyor.",
      "You will find that this one was built for people who don't wish to meet. Everything in it waits for something else: a hat for me, five plates for the Trustees, a parcel for somebody to own up to it.",
      "I let it go on for years. It wants somebody to go round in the right order.",
      "I shan't come down. I should only sit in the Study.",
      "O. Sarr",
    ],
  },
  jobs: {
    "old-telephone": { when: { stands: "tracing" }, say: "There's one more call to make, to the Tracing Room, to say that we're closing. It has to be there to ring." },
    "old-library": { when: { stands: "study" }, say: "The heavy parcel was for the Director all along. It has to be sent on while there's a Study to send it to." },
    "old-music": { when: { beside: ["music", "boardroom"] }, say: "The Board would like the tune once more, through the wall. They have to be there to hear it." },
    "old-kitchen": { ...gone("boardroom"), say: "Five plates have never come back from the Boardroom. Until that has been cleared, there's washing-up." },
    "old-waiting": { ...gone("study"), say: "Somebody's hat has waited here since June to see the Director. It will go when there's no Study to wait for." },
    "old-crossing-west": { ...needs("dark"), say: "There's a crack in this wall that nobody can find by day. In the dark it's a line of light." },
    "old-passage-south": { ...needs("dark"), say: "The arrows on this wall have to be wiped off. They only show in the dark." },
  },
  found: {
    "old-crossing-west": "The crack goes right through. On the other side somebody has stuffed it with a page of the catalogue.",
    "old-crossing-middle": "The pipes are down there, six joints, all tight. You leave them be.",
    "old-crossing-east": "A tray, and on it a cup, and in the cup a ring for each day nobody came for it.",
    "old-passage-south": "The arrows go in a circle.",
    "old-passage-north": "It's a long way to walk with somebody else's post.",
    "old-study": "Behind the cupboard is the back of another cupboard. They share a hinge.",
    "old-kitchen": "The hoist comes up by itself, to see where everyone is.",
    "old-waiting": "The hat goes. Under it, on the seat, is a card: Back in five minutes.",
    "old-library": "Not one book in it is about anything else but books.",
    "old-music": "The piano goes out on its side, and something slides from under the lid.",
    "old-telephone": "It rings once more, after it's gone.",
    "old-boardroom": "Five chairs, pushed in. The one at the head has never been sat on.",
    "old-tracing": "The glass has gone, and you can see the day without anything in front of it.",
  },
  hidden: {
    room: "old-music", name: "The music",
    lines: [
      "It's the tune that Mr Wray plays. The left hand is in black, and he has worn the corner through with turning.",
      "Where the right hand should be, he has written: For whoever turns up.",
      "Somebody has. It's in violet, and it's upside down, as if it had been put in from underneath.",
      "You try it over on the edge of the lid. It fits.",
    ],
  },
  down: "Somewhere a piano is being tried, with one hand. Then, after a bit, with two.",
  cards: {
    bells: {
      name: "The bells", room: 5, look: "row", as: "As they hang",
      note: "No names on them still. Whoever's new will have to work it out as I did. Five hints is four more than I got. N. Pell",
      lines: [
        { id: "board", text: "The Board and the Library hang side by side.", so: { next: ["boardroom", "library"] } },
        { id: "music", text: "The Music Room hangs next to the Waiting Room.", so: { next: ["music", "waiting"] } },
        { id: "rank", text: "The Study hangs somewhere to the right of the Music Room.", so: { before: ["music", "study"] } },
        { id: "callers", text: "The Waiting Room hangs at one end.", so: { end: "waiting" } },
        { id: "five", text: "The Board doesn't hang at an end.", so: { not: { end: "boardroom" } } },
        { id: "study", text: "The Study doesn't hang at an end.", so: { not: { end: "study" } } },
        { id: "piano", text: "The Music Room doesn't hang at an end.", so: { not: { end: "music" } } },
        { id: "books", text: "The Board hangs somewhere to the left of the Library.", so: { before: ["boardroom", "library"] } },
        { id: "noise", text: "The Music Room and the Board don't hang side by side.", so: { not: { next: ["music", "boardroom"] } } },
      ],
    },
  },
};

const HOUSE_1924 = {
  id: "1924", name: "The house of 1924", short: "1924", weather: 64, alone: true,
  rules: ["The Hearth Hall warms the rooms it shares a wall with. Passages and Crossings carry nothing here.", LIGHT],
  letter: {
    title: "A letter from Miss Lorne",
    lines: [
      "To the Surveyor.",
      "This is the one I did first, so you'll find some mistakes in it. Some of them are load-bearing.",
      "Please put the fire out nicely. It was the first thing they asked for.",
      "The cart comes to the shed, and there's only one trip in it.",
      "H. Lorne",
    ],
  },
  jobs: {
    "early-field": { ...needs("cold"), say: "The level goes back in its case. It's brass, and while it's warm it won't fit." },
    "early-instruments": { ...needs("dark"), say: "The big lens comes out of its mount in the dark. In daylight it sets fire to things." },
    "early-passage": { ...needs("lit"), say: "There's a notice to come down, and it's held by very small tacks. You'd want to see them." },
    "early-shed": { ...gone("field"), say: "The cart isn't to leave half empty. Everything in the Field Office goes on it first." },
    "early-pantry": { ...gone("hearth"), say: "The ham is for whoever is sitting by the fire. When there's no Hearth Hall, there's nobody to keep it for." },
  },
  // It was laid damper, paper, sticks, match. It goes out from the top down, and the
  // damper is last.
  machine: {
    id: "fire", room: "early-hearth", name: "The fire", say: "The fire has to be put out before the room can go.",
    does: "Put it out", leave: "Leave it burning", left: "You lay it all together again, and leave it burning.",
    card: [
      "How to put this fire out.",
      "Never with water. The brick would go off like a gun.",
      "Never shut the damper on anything that's showing. You'd smoke the house.",
      "Ash lies on embers. It won't lie on flames.",
      "It will tick for an hour. That's only the chimney saying goodnight.",
      "H.L.",
    ],
    start: "lit", end: "out",
    choices: [["damper", "Push the damper in"], ["rake", "Rake it apart"], ["ash", "Shovel ash on it"], ["water", "Pour on the bucket"]],
    steps: [
      { on: "water", say: "You lift the bucket, and the bricks tick at you. You put it down again." },
      { from: "lit", on: "rake", to: "raked", say: "It falls into three pieces, and none of them is enough for a flame. They lie there and glow." },
      { from: "lit", on: "ash", say: "The ash goes up the chimney with the sparks." },
      { from: "lit", on: "damper", say: "Smoke rolls out over your shoes. You pull the damper open, and stand in the doorway for a bit." },
      { from: "raked", on: "rake", to: "lit", say: "You rake it together again. It catches at once, as if it had only been resting." },
      { from: "raked", on: "damper", say: "It isn't much smoke, but it's all of it. You pull the damper open again." },
      { from: "raked", on: "ash", to: "banked", say: "It goes over them like a blanket. The light on the ceiling goes out." },
      { from: "banked", on: "ash", say: "They're covered." },
      { from: "banked", on: "rake", to: "raked", say: "You turn them up again. They're still red underneath." },
      { from: "banked", on: "damper", to: "out", say: "It shuts with a sigh, and brings down a little soot. The bricks begin to tick." },
    ],
  },
  found: {
    "early-crossing": "There's a clean ring on the boards, the size of a dinner plate.",
    "early-passage": "It ran up to a door in the north wall, and the door gave on the grass. It still does.",
    "early-stair": "Thirteen treads. You go up them, to be polite, and come down.",
    "early-clock": "It goes on ticking until you're out of earshot. After that you can't say.",
    "early-field": "The level goes into its case with a click. It says that the ground is quite flat.",
    "early-shed": "The cart goes off over the field with all of it, and doesn't leave a track.",
    "early-hearth": "Somebody has written on the back of the chimney breast, where only a sweep would see it: NOT BAD.",
    "early-instruments": "The lens is out and in its box. The spot it always threw on the wall takes a moment to notice.",
    "early-pantry": "The safe stays. It's cut into the outside wall, and there's no wall now, and it stays.",
    "early-parlour": "Five armchairs, all turned to the window. You can see why.",
    "early-drafting": "The chalk comes off on your knees. There's an envelope under the last board.",
    "early-middle": "Four doors, and you go out by one of them. It isn't bad, for a passage.",
    "west-garden": "The lavender can stay. It never needed a house.",
    "east-garden": "The label says FOR BALANCE. You look at the other one, and leave this too.",
  },
  hidden: {
    room: "early-drafting", name: "An envelope: To whoever takes it down",
    lines: [
      "I expect that somebody will, in the end. I hope it's somebody who goes round and says goodbye to the rooms.",
      "Don't take up the front door. I didn't put it there, and it isn't ours.",
      "Leave the grass as you would like to find it. And if you can spare a word or two for whoever comes next, do. I'd have been glad of one.",
      "H.L.",
    ],
  },
  down: "There's nothing behind the front door but the field. It looks as if it could wait.",
  cards: {
    pegs: {
      name: "The pegs", room: 5, look: "row", as: "As they hang",
      note: "I use them in this order, and I've been asked why often enough. Five reasons, please, and then we can all stop. H.L.",
      lines: [
        { id: "tangle", text: "The chain and the staff don't hang side by side.", so: { not: { next: ["chain", "staff"] } } },
        { id: "ink", text: "The pencil and the pen don't hang side by side.", so: { not: { next: ["pencil", "pen"] } } },
        { id: "first", text: "The pencil is wanted before the chain.", so: { before: ["pencil", "chain"] } },
        { id: "far", text: "The chain is wanted before the staff.", so: { before: ["chain", "staff"] } },
        { id: "flat", text: "The level is wanted before the pen.", so: { before: ["level", "pen"] } },
        { id: "sure", text: "The chain is wanted before the pen.", so: { before: ["chain", "pen"] } },
        { id: "two", text: "Two things hang between the pencil and the staff.", so: { between: ["pencil", "staff", 2] } },
        { id: "level", text: "The level doesn't hang at an end.", so: { not: { end: "level" } } },
        { id: "chain", text: "The chain doesn't hang at an end.", so: { not: { end: "chain" } } },
      ],
    },
  },
};

export const REST = [ANNEXE, HOUSE_1937, HOUSE_1924];
