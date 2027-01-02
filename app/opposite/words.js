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
  larder: "Most of a cheese, and a mousetrap nobody’s set.",
  sewing: "A hem, half done. The needle’s still threaded.",
  billiard: "You pot the red. It comes back.",
  switch: "Every line’s dead but one.",
  darkroom: "Something’s coming up in the tray.",
  spare: "A canvas bag, and a letter.",
  school: "Chalk dust. It comes off on your sleeve.",
  lookout: "It’s trained on the other house, and it won’t be turned.",
  top: "Two dials on one clock, and two weights on one chain. When one of them goes down, the other comes up. Each has the day of the month in a little window. Yours is right. The other one’s got yesterday.",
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
  sewing: "“It STRUCK at me. I only walked in. V.”",
  billiard: "“Didn’t have to look for this one today. It was just here. V.”",
  larder: "“You don’t notice going through a room that’s stopped moving. I did six and it was still breakfast. V.”",
  switch: "“There’s no telephone exchange on the plans. I’ve GOT the plans. V.”",
  darkroom: "“Can’t stop in here. It shows you things you haven’t done yet. V.”",
  school: "“Whoever wrote that on the board: thank you. V.”",
  lookout: "“I can see straight in. Sorry. I only look at the clocks. V.”",
  spare: "“This one’s mine. Mind the bag. V.”",
  top: "“Counted them going up. Nine. See you here. V.”",
  // By the bell-pulls.
  "laundry-pull": "“Nothing, all day Monday. Then the clock struck, and I tried it again, and it RANG. V.”",
  "store-pull": "“Sun, cat, mouse. Then I lost my place, and it only rang the once. V.”",
  // And from when you're up at night.
  "stairs-late": "“Went up in the dark with my map, and it was no use at all. The DAY BEFORE’S was. Every room. V.”",
  "bathroom-late": "“Ran after her. You can’t catch her up, she’s never late and she doesn’t hang about. You’d have to be in there FIRST. V.”",
  "ladder-late": "“Bolted, on the outside. Who bolts a hatch on the OUTSIDE? V.”",
  // The second one in some rooms, once you've met.
  "kitchen-2": "“Is it still hot, where you are? It’s always hot. I’ve stopped asking who cooks. Ines.”",
  "laundry-2": "“My sheets are on your line. I looked for them all Tuesday. I.V.”",
  "lookout-2": "“I see you’ve found this. Wave, next time. I’ll wave first. I.V.”",
  "study-2": "“Wrote to the firm about you. Tore it up. How would you put it? I.V.”",
  "nursery-2": "“I don’t mind it so much now. Look in the little house’s window. Then look behind you. Only joking. I.V.”",
  "library-2": "“Twice a day, it says. In here, and then out there. I think we’re the tide. I.V.”",
  "school-2": "“Whoever wrote that on the board: it was me, wasn’t it. Or it will be. I.V.”",
  "gallery-2": "“Number four’s got your jacket on. That wasn’t there yesterday. I mean mine wasn’t. I.V.”",
  "dining-2": "“Six places, and two of us. I had the soup. Yours is probably the same soup. I.V.”",
  "spare-2": "“I’ve packed. I’m not going till you say. I.V.”",
  "top-2": "“If you’re reading this on your way up, I was on my way down. I.V.”",
  "plants-2": "“I’ve left you the good chair. It’ll have kept. I.V.”",
  "sewing-2": "“Finished that hem. It only took thirty-one years. I.V.”",
  "plants-pear": "“There’s a pear in a pot in here that’s never come to anything. It doesn’t want me, it wants sixty years. I don’t know anybody with sixty years. I.V.”",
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
  "slip-clocks": { title: "Under the front door", lines: ["What’s the matter with all your clocks?", "Mine are just as bad, bar one or two that have come right. Light me one of yours that’s RIGHT, and nothing else. The hall doesn’t count. Everybody’s hall is right.", V] },
  lodestone: { title: "Round a lump of brass", lines: ["That’s the sort. It struck, didn’t it? They don’t go anywhere, once they’ve struck. I’ve four of them now, just standing there in the morning.", "This is a lodestone, it says on it. Hold it to a door and think of a room whose clock you’ve looked at. Once a day. It gets tired, and so do I.", V] },
  "slip-hands": { title: "Under the front door", lines: ["I’ve a clock here that’s 3 h 25 min ahead. Where does it LIVE?", "One window, please.", V] },
  watch: { title: "In a watch case", lines: ["So you’ve worked it out. It took me two days and the back of my hand.", "Have my watch. An hour for each window along, and five minutes for each floor up, and it doesn’t argue. It’ll mark them on your map for you.", "I’ve put the date on it right twice and it won’t have it.", V] },
  cagekey: { title: "Tied to a small key", lines: ["Thank you. I wanted to see whether it was you, or only the house.", "This is off the firm’s ring, and it does the cage in the cellar. I’ve looked in mine. I haven’t touched it.", V] },
  "slip-house": { title: "Under the front door", lines: ["That’s my house, as it stands. Every light’s a room that’s where it was built to be.", "Show me yours. Seven of them or more, whichever you like, and nobody who’s in the wrong place.", V] },
  roofkey: { title: "On a long key", lines: ["Look at it! It’s like a house.", "There’s one clock left. It’s at the very top, in the middle, and it won’t come on any dial without this. It takes three fuses to run, which is more than I’ve ever had spare.", "I’m going up. I’ll wait for you there.", V] },
  "slip-both": { title: "Under the front door", lines: ["I put everything out last night and went to bed. And there you were in the morning paper, as it were: my whole front, lit up, and not by me.", "They were YOURS. They’re what you’d had on the night before. I don’t think I’ve been as clever as I thought.", "Could we both have the same thing on for once? Anything you like. Three windows or more, so I know you mean it.", "— Ines V."] },
  lever: { title: "Tied to a brass handle", lines: ["There! Both of us. I stood in the square and turned round and round.", "This goes on the side of your fuse board. It does the lamp in every room that’s home, all at once. All on, or all off. The firm’s very proud of it.", "So that’s how it goes. What you do tonight, I do tomorrow. Mind what you do.", "— Ines V."] },
  "slip-between": { title: "Under the front door", lines: ["Here’s something nobody’s ever seen: this house with every window lit.", "I can’t do it on my own, because I only ever get what you had. But between us? Half of them tonight, and the other half tomorrow, while I’ve got yours on. Every window there is, none of them twice, and the same for each of us.", "Never mind the halls. The halls are always on.", "— Ines V."] },
  meter: { title: "The meter card", lines: ["It was hanging by your meter all along, she says. She’s sent you hers as well, and there’s only one line on that.", "Yours has a line for every year, each with the reading and somebody’s initials. It’s been read on the same day every time. It’s never once stopped.", "The top line’s in pencil: I.V. The bottom one’s blank, and it’s waiting for you. You count them. There are thirty-one."] },
  "slip-wait": { title: "Under the front door", lines: ["Every window. I cried a bit. Don’t put that on the job sheet.", "I’ve been thinking about when I get out of here. I’ll go home, and I’ll have my tea, and you won’t have been born, or you’ll be at school.", "How long have I got to wait? You know how I like a number. I’ll count your windows, and this time I’ll count the hall.", "— Ines V."] },
  envelope: { title: "With a sealed envelope", lines: ["Thirty-one. All right. That’s not so bad. I’ll be sixty. I shall have a better coat.", "I’ve written down the address and the day. Don’t open the envelope till it’s off.", "It’s the red switch. I’ve got the other end of it. I can’t do it WHEN you do, you know that, I can only do what you did yesterday. So go down and throw it, and look at the time. Then do it again tomorrow, at the same time, and I’ll be there.", "— Ines"] },
  opened: { title: "In the envelope", lines: ["It’s the other half of your job sheet. The fold’s been flat for a very long time.", "“Premises: 11 Garnet Square. Two electricians. Send the one in the yellow jacket, on the day. They’ll need three fuses, and they won’t eat unless they’re told.”", "“Take as long as it takes.”", "It’s signed for the firm, in pencil, I. Varga. There’s a small V under it, out of habit."] },
  "phone-out": { title: "On the telephone", lines: ["There’s a line. It rings at the other end, and somebody picks it up, and doesn’t speak.", "You can hear the hall they’re standing in. There’s a case being put down on a tiled floor.", "“Hello?” you say. “Who is this?”", "It goes dead. It takes you a minute."] },
  "phone-both": { title: "On the telephone", lines: ["“Whatever you have on tonight, I’ll have on tomorrow,” she says. “So tomorrow, have it on again.”"] },
  "phone-between": { title: "On the telephone", lines: ["“I’ll be wearing what you wore yesterday,” she says. “So light the ones that I HAVEN’T got. Twenty-two for me and twenty-two for you, if you leave out the halls.”"] },
  "phone-wait": { title: "On the telephone", lines: ["“It’s on the meter card,” she says. “There’s a line a year. I’d count them myself, but mine’s only got the one.”"] },
  "sampler-1": { title: "A sampler, with one cross", lines: ["Up gets the Sun, and up gets the Cat,", "And up gets the Mouse, to be out of the way.", "It’s in red wool and blue, and there’s one cross at the foot of it. “A. Orme, aged 9.”"] },
  "sampler-2": { title: "A sampler, with two crosses", lines: ["The Boot’s at the door and the Crown’s on the hat,", "The Ship’s on the water the rest of the day.", "It’s in red wool and blue, and there are two crosses at the foot of it. “A. Orme, aged 9.”"] },
  "sampler-3": { title: "A sampler, with three crosses", lines: ["The Fish is for supper, the Star’s on the sill,", "The Moon’s at the window, and everything’s still.", "It’s in red wool and blue, and there are three crosses at the foot of it. “A. Orme, aged 9.”"] },
  orme: { title: "The household book", lines: ["It’s ruled in columns, in a round hand, and it’s up to date.", "“Hot dinner in the kitchen, daily. Somebody eats it, and it isn’t my place to ask who.”", "“There are two of them now. Each of them’s seen that there’s somebody opposite. It hasn’t crossed either of their minds to look for me.”", "“I go round when they’ve gone up. The rooms are no trouble at night. They stay where I put them.”", "“Bells: nobody’s rung them in their right order since I was nine. If anybody does, they’re to have breakfast.”", "A. Orme, housekeeper."] },
  roof: { title: "On the roof", lines: ["Three kitchen chairs, side by side, facing the square. They’ve been out in all weathers.", "Somebody’s cut a picture into the lead by your feet: a tall house, and four of its windows filled in. Under it: IF THERE’S TO BE COMPANY."] },
  "roof-letter": { title: "On the middle chair", lines: ["“There you are. I’d begun to think I only put the chairs out for the wet.”", "“I had the two of you down as lodgers. One in a blue jersey, and one in a yellow coat who never wipes their feet.”", "“I’m not over the square, whatever it looks like. I’m behind her, as far as she’s behind you. You’ll not see my house by day. I only get the nights.”", "“These are my keys. I’ve not locked a door since I was nine, so I couldn’t tell you who does.”", "A. Orme."] },
  bark: { title: "Cut in the bark", lines: ["Somebody’s cut a front into it, windows and all, and cut some of them deeper than the rest. It’s a long time ago. The bark’s grown over the upper floors, and only the bottom four can still be read."] },
  tin: { title: "An album, in a tin", lines: ["“For whoever left me the pear.”", "“These are your evenings, all of them, as they got here. I can’t put them in a frame, so I drew them.”"] },
  "all-three": { title: "Under the plate", lines: ["“Three nights I had it on, and on the third I put my slippers on and went out on the step, and there was mine, and there was hers, and there was yours.”", "“I’d never seen my own front lit. One’s always inside.”", "“Ines had gone up. She never was any good after nine o’clock. I’ll tell her all about it in the morning.”", "“That’s all I wanted. The pears are very good this year.”", "A. Orme."] },
  blackboard: { title: "On the blackboard", lines: ["HOURS go along.", "MINUTES go up, in fives.", "Where do YOU go?"] },
  bag: { title: "On the bed in the spare room", lines: ["A canvas bag, with a tin mug in it, a clean collar and half a railway ticket.", "And a letter, not finished. “Dear Mum, It’s a funny sort of job. The rooms are nicer than ours and there’s nobody in them, except that there’s somebody opposite. I don’t think they know what they’re here for either. I’ll be home by”", "That’s as far as it goes. The ink’s wet."] },
  line: { title: "In the switch room", lines: ["You put the plug in the only socket with a light over it.", "Somebody’s humming a waltz, a little flat. They stop.", "“Is somebody THERE?”", "The light goes out."] },
  print: { title: "In the tray", lines: ["It’s still coming up. It’s the front of this house, with the light gone, and the windows that are lit are the ones you’d have if the evening came now."] },
  crate: { title: "In the crate", lines: ["A mains switch, painted red, with the firm’s seal on it. Two cables go into it. One’s from your meter. The other goes off under the floor, toward the square.", "There are two tags on it, tied with the same string. One has your name and yesterday’s date. The other’s in pencil: I. VARGA. It’s the same day and the same month, and the year that’s on the back of the photograph.", "You try the switch. It’s stiff. It wants somebody at the other end."] },
  "phone-clocks": { title: "On the telephone", lines: ["“You’ll know when you’ve got one,” somebody says. “It strikes. And it’s still there in the morning. Light me that.”"] },
  "phone-hands": { title: "On the telephone", lines: ["“Hours go along,” somebody says. “Minutes go up. In fives, obviously.”"] },
  "phone-dark": { title: "On the telephone", lines: ["“I put everything out,” somebody says. “Every single one. It was very dark. It’s your turn.”"] },
  "phone-house": { title: "On the telephone", lines: ["“Any seven,” somebody says. “So long as they’re all at home. And put the others OUT.”"] },
  "phone-home": { title: "On the telephone", lines: ["“You’ve got a yellow jacket,” she says. “I didn’t know that. I had you down as older.”", "You say your name, and who sent you. She says they sent her, too. On Monday. She’s Ines. She says there’s one sandwich left and you can have it.", "You ask what Monday that was, and she tells you, and then she says the year.", "You don’t say anything.", "“Oh,” she says."] },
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
  cageOpen: "The red switch. It’s stiff, and it wants somebody at the other end.",
  once: (now) => `It gives a quarter of an inch, and comes back up. There’s nobody at the other end. It’s ${now}.`,
  missed: (now, then) => `It gives a quarter of an inch, and comes back up. It’s ${now}. Yesterday it was ${then}.`,
  again: "It gives, and it stays where you’ve put it. Somebody’s got hold of the other end.",
  ask: "It’s all the way down but for the last click.",
  notYet: "You let it up, slowly. Whoever’s on the other end lets it up too.",
  done: "The switch is down, and the seal’s broken. The meter’s stopped.",
  leverOn: (n) => (n === 1 ? "One lamp comes on, somewhere up there." : `${n} lamps come on, all the way up.`),
  leverOff: (n) => (n === 1 ? "One lamp goes out, somewhere up there." : `${n} lamps go out, all the way up.`),
  leverNone: "It’s for rooms that are home, and there aren’t any.",
  empty: "The shaft’s empty. It’s a good deal wider down here than any of the hatches upstairs.",
  trunk: "The green trunk, at the foot of the shaft. The fall has sprung its lock.",
  accumulator: "The accumulator, at the foot of the shaft, and not a drop spilt.",
};
export const FLOORS = ["the ground floor", "the first floor", "the second floor", "the third floor", "the fourth floor", "the fifth floor", "the sixth floor", "the seventh floor", "the eighth floor"];
export const THINGS = { pencil: "A pencil stub", servicekey: "The service key", dial: "A spare dial", jemmy: "A second jemmy", photograph: "A photograph", board: "The fuse board, working", lodestone: "A lodestone", watch: "A wristwatch", cagekey: "The cage key", roofkey: "The roof key", lever: "The firm’s lever", meter: "The meter card", envelope: "A sealed envelope", lamp: "A hand lamp", passkey: "The housekeeper’s keys" };
export const ABOUT = { pencil: "The map keeps what the clocks said.", servicekey: "Opens the door by the coats, in the front hall.", dial: "Once a day, another three rooms at a door.", jemmy: "Two walls a day can be opened.", photograph: "With a year on the back of it.", board: "A fuse more every morning. The second floor never locks.", lodestone: "Once a day, calls a room to a door, if you’ve read its clock.", watch: "Marks the map with where the clocks belong.", cagekey: "Opens the cage in the cellar.", roofkey: "For the middle of the top floor.", lever: "By the fuse board. Every lamp that’s home, at once.", meter: "A line for every year.", envelope: "Not till it’s off.", lamp: "Enough to stay up by, once the evening’s over.", passkey: "No door in the house will be locked to you." };
// What's said when a room comes home, and what the telescope shows.
export const STRUCK = ["It strikes, and it’s right. Something settles in the walls.", "It strikes, and the walls settle round you.", "It strikes. That’s another that won’t be going anywhere."];
export const ACROSS = { seen: (name, floor, n) => `${name} over there, on ${floor}, where your map would have window ${n}. Its clock’s right.`, none: "There’s nothing over there that you haven’t a place for.", her: "She’s at a window, in a blue jersey, with a cup of tea. She’s already waving.", after: "Somebody’s drawing their curtains. They’re nobody you know." };
export const WHOLE = "It strikes, and the one below it strikes, and then every clock in the house does, all together and all right. That’s the last of them. It’s as it was built.";
export const HOME = { title: "Somebody’s home", lines: ["That’s the first of the endings, and there’s one more.", "The days go on. The job sheet still says what it said."] };
// The last morning, a line at a time, and the card after it.
export const MORNING = ["It’s very quiet. Nothing’s humming.", "The front door’s open.", "It’s only a house. Somebody lives there. Several people do.", "There’s somebody by the lamp post, in a good coat.", "“You took your time,” she says."];
export const END = { title: "The end", lines: ["The meter at 11 Garnet Square has stopped. Two electricians were sent, and two came out.", "She’s brought a sandwich.", "The house is still there, if you’d like to go on with it. There’s nobody left to ask you anything."] };
export const HEAVY = { accumulator: { label: "Lift the accumulator", name: "the accumulator", down: "You put it down." }, trunk: { label: "Lift the green trunk", name: "the green trunk", down: "You put it down." }, pear: { label: "Lift the pot", name: "the pear, in its pot", down: "You put it down." } };
// What takes days to come to anything.
const NUMBERS = ["none", "one", "two", "three", "four", "five", "six", "seven"];
export const THREADS = {
  lifted: { accumulator: "You’ve got it. It isn’t something you’d want to carry up a ladder.", trunk: "You’ve got it. It isn’t something you’d want to carry up a ladder.", pear: "You’ve got it. It’s a bare stick in a pot, and there’s a label on it: PEAR. TO BE PLANTED OUT. CROPS AT FIFTEEN YEARS, BEST AT SIXTY." },
  label: "A bare stick in a pot, with a label on it: PEAR. TO BE PLANTED OUT. CROPS AT FIFTEEN YEARS, BEST AT SIXTY.",
  tips: "The stick’s too tall for the hatch, and it’d tip over. You keep hold of it.",
  // Her table, and what's put on it.
  big: "You’d have the table over. It’d never stand on there.",
  under: "You could put it in at this end, but it’s the bottom already. It’d have to come down from somewhere.",
  table: "There’s a clear space on it, by the lamp, no bigger round than a flowerpot. The cloth’s worn in a ring there, where things have been left.",
  put: "You put it down in the clear space on the cloth, as if it had been kept for it.",
  there: "It’s where you left it. It looks very small.",
  worn: "There’s the clear space, and the ring in the cloth, and nothing on it.",
  space: "“Whatever’s left on my table of an evening isn’t there by the morning. It comes to me, sixty-two years before it was put there. So it’s no use leaving me dinner. I like a thing that wants the time.”",
  grew: "“Found a pear on the table, in a pot, with its label on. Had it put in by the railings, at the end, where it’ll get the sun.”",
  kept: "The house is just as you left it last night, rooms and lamps and all. There’s something on the hall floor, with a lid on it, and a card.",
  before: "You’ve seen both of those before.",
  hung: "“I’ve hung a tin in the pear tree, for whoever it was. It’s well up, outside a window nobody’s room belongs behind, so that nobody’ll get at it who hasn’t gone to some trouble.”",
  wished: (the) => `“I drew every evening of theirs, as it came. There’s one I’d have again. The last room they were in, that day, was ${the}.”`,
  after: "“They had it on for me three nights. I went out on the step in my slippers and looked.”",
  // The morning after, and the tree.
  leaves: "There are leaves on the hall floor. They’ve blown in under the front door.",
  step: "leaves have blown in",
  outside: "The pavement, and a pear tree by the railings. Arrow keys look around.",
  grown: "It’s a pear tree, and it’s taller than the third floor. You’d have said that it had always been there.",
  again: "The pear tree. There are leaves all over the pavement.",
  tin: "There’s a tin hanging up there by its handle, on the third floor, where your map would have window 5. You’d never reach it from down here.",
  pears: "There’s nothing hanging up there now but pears.",
  sixty: "It’s a pear tree, by the railings, and it comes up past the third floor. It wasn’t there yesterday. It’s been there sixty years.",
  near: { here: "There’s a branch of the pear tree right outside, and a tin hanging from it by its handle.", side: "There’s a tin hanging in the pear tree, outside the next window along.", up: "There’s a tin hanging in the pear tree, outside the window over this one.", down: "There’s a tin hanging in the pear tree, outside the window under this one." },
  opened: "You lean out, and unhook it. It’s rusted shut, and then it isn’t.",
  picked: (light) => `You lean out and pick one. It’s perfectly ripe. ${light}.`,
  eaten: "You’ve had today’s. They’d make you ill.",
  // The album.
  flyleaf: (n) => `“There’s one I’d have again, for all of us at once. It had ${NUMBERS[n]} on, besides the hall.”`,
  // The evenings themselves, and the mornings after.
  ends: { 1: "That’s the one. It’s on in yours.", 2: "That’s the one again. It’s on in yours, and it’s on in hers.", 3: "It’s on in all three." },
  card: {
    first: "“That’s the one! Ines has it tonight, and I have it the night after. I’ve left it all on for you, rooms and lamps. Don’t you dare put it out.”",
    again: "“Ines had it. It’s on in mine tonight. I’ve left everything as it was. Don’t touch a thing.”",
    off: "“It had only got as far as Ines, and you’d something else on by the time it got to me. All of us at once, I said.”",
    other: "“I’ve that one in the album too. It isn’t the one I’d have again.”",
    three: "“There’s a letter under the plate.”",
  },
  third: "Over her roof, there’s another one.",
  beyond: "And over that one, there’s Mrs Orme’s.",
  three: ["Yours", "Ines’s", "Mrs Orme’s"],
};
// The bell-pulls, and what they bring.
export const PLATES = { sun: "the sun", cat: "a cat", mouse: "a mouse", boot: "a boot", crown: "a crown", ship: "a ship", fish: "a fish", star: "a star", moon: "the moon", hare: "a hare", pear: "a pear", feather: "a feather", anchor: "an anchor", kite: "a kite", candle: "a candle", snail: "a snail", drum: "a drum", leaf: "a leaf", spoon: "a spoon", bee: "a bee", heart: "a heart", egg: "an egg", umbrella: "an umbrella", horseshoe: "a horseshoe", cloud: "a cloud", acorn: "an acorn", tree: "a tree", wheel: "a wheel", cup: "a cup", comb: "a comb", scissors: "a pair of scissors" };
const TIMES = ["", "once", "twice", "three times", "four times", "five times", "six times", "seven times", "eight times", "nine times"];
export const PULLED = ({ plate, rang, opened, hushed }, floor) => `There’s ${PLATES[plate]} on the plate. You turn the handle, and ${rang ? `${floor ? "a long way down" : "under your feet"} a bell rings${rang === 1 ? "," : ""} ${TIMES[rang]}${opened ? ". Then all of them ring at once, and something down there lets go of a latch." : hushed ? ", and the others go quiet." : "."}` : "there’s nothing on the end of the wire."}`;
export const BELOW = "There’s no seeing the evening from down here. It’ll keep until you’re back in the house."; // in the notebook
export const BELOWNIGHT = "You’re in the cellar, under the front hall.";
export const PEAL = { title: "The bells", lines: ["Thirty-one of them, on a board on the cellar wall, each on a spring with a small brass plate under it. The board’s nine rows high and five across, with gaps.", "Nine of them are polished. The rest have gone green."], swinging: (plates) => `${plates.length === 1 ? "One’s" : "Some are"} still swinging: ${plates.map((v) => PLATES[v]).join(", ")}.` };
export const KEEPER = {
  // In her book, from the next day, and as you get further.
  since: ["“Bells: rung, all nine, in their order, and not by me. Breakfast for one, daily.”", "“Lamp: whoever’s up last may have the loan of it. They’re not to mind the rooms. I do yesterday’s. Today’s aren’t finished with.”"],
  round: "“I look in at the same rooms at the same time, and I don’t wait about. Nobody’s ever kept me company all the way.”",
  // And on a card with the breakfast, after a night when somebody has.
  card: ({ all, to, missed, lamp }, the) => `“${lamp ? "That’s the lamp I sewed when I was nine, window for window. I never thought to see it lit. I sat and looked at it till it went out." : all ? "Company, all the way round. I’ve drawn the bolt." : `${to ? `Company as far as ${the(to)}` : `You weren’t in ${the(missed)}`}. I finished by myself. I’ve left the rooms you came by made up.`}”`,
  chairs: "“I’ll sit out when there’s four lit, the same as in the painting. I’ll not sit out for less.”",
  sat: "“Company, on the roof. Three chairs out. The third’s not been sat in.”",
  whole: "“Every clock in the house right, and all at once. I had to sit down. I’d not heard that since I was nine.”",
  shut: "There’s no handle on it, and no keyhole. There’s a bell over it, and it’s polished, but there’s nothing on its plate.",
  inside: "It’s warm in here.",
  cups: "Three cups. Two of them have never been used. The other one’s warm.",
  two: "Three cups. Two of them are warm. The other one’s never been used.",
  hooks: "Three hooks. Two of the lamps have gone, and the paper’s darker where they hung. The third one’s lit. You leave it. It’s somebody’s.",
  borrow: "You take the last one down. It’s warm, and it’s full.",
  hung: "Three hooks, and nothing on any of them.",
  calendar: (photo) => `It’s today’s day, and today’s month. ${photo ? "The year’s a long way before the one on the photograph." : "The year isn’t right. It isn’t even close."}`,
  fire: "Somebody’s put more coal on, not ten minutes ago.",
};
export const BREAKFAST = ["Two eggs and a slice of toast, and it’s all still hot.", "Kippers. You eat them on the bottom stair.", "Porridge, with a spoon stood up in it.", "Toast and marmalade, cut into triangles."];
// The nights.
const often = (n) => (n === 1 ? "once" : TIMES[n]);
export const NIGHTS = {
  first: "Nine o’clock. It’s dark, and the rooms aren’t quite as you left them.",
  again: "Nine o’clock, and it’s the house as it was yesterday.",
  made: "Nine o’clock, and it’s the house as it was yesterday. Some of the rooms you came by on other nights are still made up.",
  room: (name, lit) => `${name}.${lit ? " The lamp’s been left on." : ""}`,
  cellar: "The cellar. You can’t hear anything from down here but the bells.",
  away: "A long way down, a bell rings by itself.",
  below: (plate) => `A bell rings by itself. It’s one of the green ones: ${PLATES[plate]}.`,
  company: (n) => `The lamp comes up, and there’s nobody by it. The bell-pull turns. A long way down a bell rings${n === 1 ? "," : ""} ${often(n)}.${n < 7 ? " Then the keys are off again." : ""}`,
  bolt: "And then, over your head, somebody draws a bolt.",
  late: "The bell-pull’s still moving. You’ve only just missed somebody.",
  near: { U: "Footsteps, overhead.", D: "Footsteps, under the floor.", L: "Somebody’s keys, on the other side of the wall on the left.", R: "Somebody’s keys, on the other side of the wall on the right.", here: "Somebody’s keys go by, and there’s nobody there." },
  wall: "It won’t open. There’s nothing behind it, tonight.",
  plate: (plate) => `There’s ${PLATES[plate]} on the plate. It’s late to be ringing for anybody.`,
  locked: "It’s locked, and there’s no light under it. She’ll be on her round.",
  across: (floor, n) => `There’s a lamp going about over there. It’s on ${floor}, where your map would have window ${n}.`,
  dark: "It’s dark over there, from top to bottom.",
  light: "It’s getting light. You’ve been up all night.",
  quiet: "You give it half an hour. Nothing rings.",
  nothing: "Ten minutes go by.",
  onway: "On the way there a bell rang by itself, a long way down.",
  view: "The square, and the house across it, in the middle of the night.",
};
export const HATCH = { shut: "There’s a hatch in the ceiling, over the ladder. It’s bolted, and the bolt’s on the outside.", day: "It’s bolted again, now that it’s day.", open: "The bolt’s off. It lifts, and there’s cold air, and stars." };
export const PAINTED = { title: "The painting", line: "A tall house on a square, in the evening. It’s nine floors high and five windows across, and four of them have been painted lit." };
// The front with the needlework's windows lit: here, over there, or both.
export const SEWN = { mine: "It’s a lamp, and it’s as tall as the house.", theirs: "There’s your lamp, over there, as tall as the house.", both: "Two lamps, and each of them’s as tall as a house." };
export const ROOF = {
  view: "The roof, at night, and the house across the square.",
  lights: (n) => (n ? `There’s light from ${n === 1 ? "one of your windows" : "your windows"} lying on the square, a long way down. ${n === 1 ? "It’s the one" : "They’re the ones"} you had on yesterday.` : "There’s no light from your windows on the square, a long way down. You’d none on yesterday."),
  nobody: "Three chairs, and the roof across the square with nobody on it.",
  soon: "Three chairs, and nobody on the roof across the square yet. The light down there’s still yesterday’s.",
  sat: "Three chairs. Yours is where you left it, and the middle one’s been moved a bit nearer.",
  sits: "There’s a lamp on the roof across the square, and somebody in a chair beside it.",
  waves: "She holds it up. You hold yours up.",
  again: "She’s out on her roof. She lifts the lamp an inch or two, and puts it down.",
  stays: "You sit up there until it’s light.",
};
