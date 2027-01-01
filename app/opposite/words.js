// SPOILERS. Everything that's said in the house. `V.` is who signs the papers.
export const SHEET = {
  title: "Job sheet",
  lines: ["Premises: 11 Garnet Square. Nine floors. Empty.", "The meter’s still turning. Somebody has left something switched on.", "Find what it is and turn it off.", "Front door key attached. Take as long as it takes."],
};

// What the thing in each room says when it's touched, after anything you get from it.
export const TOUCH = {
  hall: "A dialling tone, and nobody.",
  corridor: "The plant in it’s been watered. Not by you.",
  stairs: "A good solid post. The stairs beyond it turn, and there’s a ceiling where they ought to go on.",
  backstairs: "It rings when you knock it, all the way up.",
  landing: "Still warm, from the sun or from somebody.",
  ladder: "Full. Something’s filling it.",
  linen: "Ironed today, by the feel of them.",
  bedroom: "Turned down on one side.",
  kitchen: "It’s still hot. It won’t be long.",
  store: "An empty nail.",
  bathroom: "It runs cold and then hot. There’s a boiler somewhere, then.",
  laundry: "You turn the handle. Nothing’s in it, and it drips.",
  study: "Blotting paper, and a pen that still writes.",
  dining: "Six places. One of them’s been used.",
  gallery: "You know none of them, and they’ve all been painted looking out of a window.",
  plants: "Tea, half drunk. It’s lukewarm.",
  keys: "A bell for attention. You ring it. It’s quite loud.",
  nursery: "It’s this house, all nine floors. One of its windows is lit. You count, and it’s the one you’re standing in.",
  workshop: "Fuses by size, screws by size, and a drawer of pencil ends.",
  boxroom: "Locked, and a V painted on the end.",
  library: "A page about tides. Somebody has underlined “twice a day”.",
  cellar: "Twenty-one fuses, and not one of them live.",
};
export const AGAIN = { record: ["A waltz, a little worn.", "It stops."] };
export const DRAWING = "On the back, in crayon, two tall houses with faces. One’s sad and one’s smiling. Underneath: THEN THE OTHER ONE DID TOO.";

// Pencil on the door frames.
export const MARKS = {
  study: "“Was on the fifth this morning. Was NOT on the fifth yesterday. V.”",
  kitchen: "“Eat first. You always think you’ll do it after. V.”",
  landing: "“If you’re stuck there’s usually a wall that’s thinner than it looks. V.”",
  boxroom: "“Too heavy to carry far. But it’d go in the dumb waiter, if the dumb waiter went anywhere. V.”",
  nursery: "“Don’t like this one. The little house is always right. V.”",
  workshop: "“Good battery under here. The board downstairs would be glad of it. V.”",
  library: "“Every clock’s wrong, but each of them’s wrong by the same amount EVERY DAY. That’s not a broken clock. V.”",
  music: "“I put the front hall on when I’m asking you something. You’d know that if you looked. V.”",
  gallery: "“The cellar side of the shaft is wide open. It’s only this end that needs lining up. V.”",
  laundry: "“All my sheets. I have been here FOUR DAYS. V.”",
  plants: "“Nice to have somewhere to sit. I can see your hall from here. V.”",
  dining: "“Laid for six again. I’ve stopped counting who’s coming. V.”",
};

const V = "— V.";
export const PAPERS = {
  sheet: { title: SHEET.title, lines: SHEET.lines },
  pencil: { title: "Round a stub of pencil", lines: ["So there IS somebody.", "I’d decided you were on a timer. Have a pencil: the rooms won’t stay put, and marking it down’s the only way to keep up.", "You got it the right way round for me, too, which is more than I’d have thought of.", V] },
  "pencil-back": { title: "Round a stub of pencil", lines: ["So there IS somebody.", "I’d decided you were on a timer. Have a pencil: the rooms won’t stay put, and marking it down’s the only way to keep up.", "You wrote it back to front, did you know? I can read it either way.", V] },
  servicekey: { title: "Tied to a key", lines: ["Service door, in your front hall, by the coats. It goes down.", "Mine sticks. Mind the third step.", "I shan’t just draw at you any more. I’ve some questions, and I’ll put my own front hall on so you can tell.", V] },
  "slip-count": { title: "Under the front door", lines: ["How many of you are there?", V] },
  dial: { title: "Inside a brass dial", lines: ["Just you, then. Just me, too.", "This came off a door that doesn’t need it now. Hold it against one of yours and you’ll get another three. It wants a night’s rest after.", V] },
  jemmy: { title: "On the handle of a jemmy", lines: ["That’s the one I see best from my kitchen. I waved. I don’t suppose you saw.", "The firm gave me two of these. You’d think they’d have said there was somebody else on the job.", V] },
  photograph: { title: "A photograph", lines: ["It’s the front of this house, from the square, in the evening. The windows that are lit are the ones you lit last night.", "It’s curled and brown at the edges. There’s a stamp on the back from the shop that printed it, with the day and the month, which are right, and a year, which isn’t.", "Under that, in pencil: “You’re very cheerful for an empty house.”"] },
  trunk: { title: "In the green trunk", lines: ["A set of work clothes, folded. The firm’s badge is on the pocket, in the old lettering.", "A job sheet with the same address on it, and the same words: find what it is, and turn it off. The name at the top is I. Varga.", "And sandwiches, in a paper bag. You try a corner. They’re fresh."] },
  "phone-first": { title: "On the telephone", lines: ["Nobody speaks. Then: “Hello? Who is this?”", "They ring off before you can say."] },
  "phone-row": { title: "On the telephone", lines: ["“All I did was put three on,” somebody says, away from the telephone. “It’s not hard. You just do it back.”"] },
  "phone-cross": { title: "On the telephone", lines: ["“Five of them,” somebody says. “Like a plus. Same as before.”"] },
  "phone-count": { title: "On the telephone", lines: ["“I only asked how many of you there are,” somebody says. A pause. “Just you, then?”"] },
  "phone-arrow": { title: "On the telephone", lines: ["“Not the arrow,” somebody says. “What it’s POINTING at.”"] },
  "phone-face": { title: "On the telephone", lines: ["“Don’t pull the same face back,” somebody says. “One of us has to cheer up first.”"] },
};
export const DOWN = {
  board: "You wire the accumulator to the board and throw the lever. Somewhere over your head a great many things click.",
  boardDone: "The board hums. There’ll be a fuse more every morning, and the second floor’s doors have stopped locking.",
  cage: "A cage, and a crate in it. There’s no keyhole on this side.",
  empty: "The shaft’s empty. It’s a good deal wider down here than any of the hatches upstairs.",
  trunk: "The green trunk, at the foot of the shaft. The fall has sprung its lock.",
  accumulator: "The accumulator, at the foot of the shaft, and not a drop spilt.",
};
export const FLOORS = ["the ground floor", "the first floor", "the second floor", "the third floor", "the fourth floor", "the fifth floor", "the sixth floor", "the seventh floor", "the eighth floor"];
export const THINGS = { pencil: "A pencil stub", servicekey: "The service key", dial: "A spare dial", jemmy: "A second jemmy", photograph: "A photograph", board: "The fuse board, working" };
export const ABOUT = { pencil: "The map keeps what the clocks said.", servicekey: "Opens the door by the coats, in the front hall.", dial: "Once a day, another three rooms at a door.", jemmy: "Two walls a day can be opened.", photograph: "With a year on the back of it.", board: "A fuse more every morning. The second floor never locks." };
export const HEAVY = { accumulator: { label: "Lift the accumulator", name: "the accumulator", down: "You put it down." }, trunk: { label: "Lift the green trunk", name: "the green trunk", down: "You put it down." } };
