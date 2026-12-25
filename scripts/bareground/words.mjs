// SPOILERS. Every word of Bare Ground that isn't a last job (plan.mjs), a card's
// line (plan.mjs) or a machine (machines.mjs). " / " is a new paragraph, as in the
// game's own documents. It never mentions the epilogue, or anything that would
// make somebody look for it.

export const LETTERS = {
  begin: "To the Surveyor. / The old houses are still down there. Nobody lives in them now, and nobody has turned anything off. / The last time one was taken down, it went in the water with the pot on and the beds made, and you know what came of that. I should like these to be done properly: a room at a time, and everything seen to. Then Miss Pell can have them for the sack. / You'll know your way about. You put them up. / One thing more. What you find out stays found out, but only for you. Somebody will come after us, and they'll have it all to do again. So would you leave word as you go? Not everything. Enough. / C. Wray",
  "1941-annexe": "To the Surveyor. / You've left the house tidy, I hear. Now mine. / The pump never minded who turned it, and it won't stop for asking. The cress is ready. There's a sheet on the line that I hung up myself and never went back for. / Mind the moth. / Nan Pell",
  1937: "To the Surveyor. / You will find that this one was built for people who don't wish to meet. Everything in it waits for something else: a hat for me, five plates for the Trustees, a parcel for somebody to own up to it. / I let it go on for years. It wants somebody to go round in the right order. / I shan't come down. I should only sit in the Study. / O. Sarr",
  1924: "To the Surveyor. / This is the one I did first, so you'll find some mistakes in it. Some of them are load-bearing. / Please put the fire out nicely. It was the first thing they asked for. / The cart comes to the shed, and there's only one trip in it. / H. Lorne",
  own: "To the Surveyor. / I have copied your house. For once I was asked to. It's the best thing that I ever copied, and I want it taken down. / Only the copy. The house stays where it is, with the kettle on. / Somebody has written to us. They have a field, and some paper, and nobody to tell them anything. We thought they might start with yours. / So take my copy down, and leave them enough to find where every room was. It'll have to be papers: each room has left one, to say what was through its doors. The grass will be black where the fire was, and that's all it will tell them. / Don't leave the lot. They'd only copy it, and I know where that gets you. / We shall each see our own room out, and be home for supper. / C. Wray",
};

export const HOW = [
  "Everything stands. Tap a room on the plan to lift it. You have to be able to walk to it, and afterwards you still have to be able to walk to all the rest.",
  "Some rooms have one last thing to be done in them. The room says what it is, and what it takes.",
  "You can put any room back, as often as you like. Nothing here is hidden, and nothing gets lost.",
  "Every doorway that opens on nothing lets the weather in. It's counted after each lift. It never stops you: it's for those who'd like to do it well.",
  "On a card, every line is true, and there's only room for some. Leave the ones that nobody could take two ways.",
];

// What a card asks for, in the hand of whoever knew the order first.
export const CARD_NOTES = {
  keys: "Somebody will have the round after me. They've six hooks and six keys, and I'm not one for writing. Five lines, and no more. T.F.",
  seats: "I should like the table laid as it was. I won't have it said that I told them where to sit. Five remarks will do. O.S.",
  size: "I've had this in my head for thirty years. If I write it out they'll follow it, and if they follow it they won't think. Give them five things to think about. N.P.",
  model: "One figure to a room, as they were that night, and one put by. I'd sooner not be asked. Five lines. M.E.",
  bells: "No names on them still. Whoever's new will have to work it out as I did. Five hints is four more than I got. N. Pell",
  pegs: "I use them in this order, and I've been asked why often enough. Five reasons, please, and then we can all stop. H.L.",
};
export const CARD_SAY = {
  right: "There's only one way to take that.",
  wrong: "Somebody could take that another way. They've left you theirs, to look at.",
  full: "There's no more room on the card.",
};

// Said as each room goes: what there is when it isn't there.
export const FOUND = {
  1941: {
    "passage-south": "The skirting goes last. That's where all the pencils went.",
    "passage-north": "Without its walls, it's a draught.",
    crossing: "Four doors, folded one on another like a hand of cards.",
    furnace: "The grass is warm. A cat you had never met gets up and leaves.",
    dynamo: "Four bolt holes, a good way apart. It was always trying to walk.",
    lodge: "Under the counter is every umbrella that anybody ever asked for.",
    refectory: "The table was too big for the door. It must have been here first.",
    records: "The shelves go, and for a moment the boxes stay where they were.",
    drawing: "One board comes up more easily than the others. There's a page under it.",
    laboratory: "It smells of violets, and then of rain.",
    twelfth: "The bed was never slept in. The chair by the window was.",
    darkroom: "You had forgotten what colour the walls were. So had they.",
    yard: "The coal cart rolls a yard by itself, and stops. It has waited years to do that.",
  },
  "1941-annexe": {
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
  1937: {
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
  1924: {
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
};

// One paper to each house, under a floor or in a sack. None of them could be got
// at while the room stood.
export const HIDDEN = {
  1941: { room: "drawing", name: "A page that was left out", text: "Rules of the drawing office. / 7. If you don't know what to leave out, leave it in. / That has been struck through. / 7. Leave out whatever they can work out for themselves. They'll like you better for it, and they'll remember it longer. / That has been struck through as well, more slowly, and beside it there's a note: Too long. They'll see it for themselves. C.W." },
  "1941-annexe": { room: "rags", name: "Miss Pell's tin", text: "Buttons. / One off every coat that ever came in the sack. A shirt doesn't mind what it turns into, but a button likes to stay a button. / Horn: the Doctor's. Brass, with ink on it: Mr Wray's, left cuff. Two alike: Mr Hale's, and he never noticed. Bone: Dr Ellery's. The big one is off Fenn's greatcoat, and he did. / I've kept them for when there's a coat to put them on. / N.P." },
  1937: { room: "old-music", name: "The music", text: "It's the tune that Mr Wray plays. The left hand is in black, and he has worn the corner through with turning. / Where the right hand should be, he has written: For whoever turns up. / Somebody has. It's in violet, and it's upside down, as if it had been put in from underneath. / You try it over on the edge of the lid. It fits." },
  1924: { room: "early-drafting", name: "An envelope: To whoever takes it down", text: "I expect that somebody will, in the end. I hope it's somebody who goes round and says goodbye to the rooms. / Don't take up the front door. I didn't put it there, and it isn't ours. / Leave the grass as you would like to find it. And if you can spare a word or two for whoever comes next, do. I'd have been glad of one. / H.L." },
};

// Said once a house is down.
export const DOWN = {
  1941: "The field is as you first saw it, but there's nothing left in it to trip over.",
  "1941-annexe": "Grass, and a grating with a long way down under it. Miss Pell has taken the sack.",
  1937: "Somewhere a piano is being tried, with one hand. Then, after a bit, with two.",
  1924: "There's nothing behind the front door but the field. It looks as if it could wait.",
};

// The player's own house, or Mr Wray's copy of it. Each of the seven leaves when
// their room does. `glad`: what they had asked for was still so. The two who asked
// for daylight have it to the end, whatever goes.
export const LEAVE = {
  lorne: { glad: "Miss Lorne opens all four of her doors, one after another. There's nobody behind any of them. “Good,” she says. “That's everyone.”", else: "Miss Lorne gets as far as the step, and sits down on it. “You go on,” she says. “I like to see everybody out.”" },
  sarr: { glad: "Dr Sarr hears somebody go by in the Passage, and knows who it is. She takes the sherry.", else: "Dr Sarr listens at the wall, and there's no Passage behind it to hear. “I'd have liked to know who was about,” she says. She takes the sherry." },
  hale: { glad: "Mr Hale waves to you from his window. Then he thinks to look round, and comes out by the door." },
  ellery: { glad: "Dr Ellery brings out her last print, still wet. It's a very good picture of a field.", else: "There's light all round Dr Ellery's door. She holds up the plate and looks at it. “That was going to be the dark,” she says. “Never mind.”" },
  fenn: { glad: "Fenn warms his hands a last time, front and back, and hangs up the keys.", else: "Fenn has his coat on already. “It was warm,” he says. “I've that to go on with.”" },
  pell: { glad: "Miss Pell hands the pot through to the Boardroom, and goes round after it.", else: "Miss Pell comes out with the pot in both hands, and no table to put it on. You all have some on the step." },
  wray: { glad: "Mr Wray blots the last line, by the window. He has smeared it with his sleeve, as he always does, and he leaves it." },
};
const NUMBERS = ["None", "One", "Two", "Three", "Four", "Five", "Six", "All seven"];
export const left = (glad) => `${NUMBERS[glad]} of them left with what they had asked for.`.replace("All seven of them", "All seven");

// A room as somebody would speak of it: "the Study", "a Passage", "Miss Lorne's Room".
const said = (content, id) => { const { name, copies } = content.plates[id]; return /^(Miss|Mr) /.test(name) ? name : `${copies > 1 ? "a" : "the"} ${name}`; };
const wallOf = (content, id) => `${said(content, id).replace(/'s Room$/, "")}'s wall`;

// A room's paper, from what is through its doors. Of two on one side it says which
// is which.
const SIDE = { N: "North", E: "East", S: "South", W: "West" };
export function paper(content, { plate, doors }) {
  const which = (d) => { const two = doors.filter((o) => o.side === d.side); return two.length < 2 ? "" : `, the ${("NS".includes(d.side) ? ["west", "east"] : ["south", "north"])[two.indexOf(d)]} one`; };
  return `${content.plates[plate].name}. ${[...doors].sort((a, b) => "NESW".indexOf(a.side) - "NESW".indexOf(b.side)).map((d) => `${SIDE[d.side]}${which(d)}: ${d.to === "grass" ? "grass" : d.wall ? wallOf(content, d.to) : said(content, d.to)}.`).join(" ")}`;
}

const lost = (content, id) => (content.plates[id].copies > 1 ? `one of the ${content.plates[id].name}s` : said(content, id));
const some = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
export const NEXT = {
  // How far the next surveyor got. They only put down what has to be so.
  stuck: (content, placed, id) => (placed ? `They have pegged out ${some[placed] || placed} of the rooms with string. Then they stop. They can't tell where ${lost(content, id)} was.` : `They walk up and down with a ball of string, and put it back in their pocket. They can't tell where ${lost(content, id)} was.`),
  done: "They have pegged out every room with string. They walk in at the front door, turn, and go through the whole house without once looking down.",
  // `spare`: a room whose paper they could have done without, if there is one.
  letter: (content, papers, spare = null) => `To whoever left these. / I was told that there'd be a field, with a front door in it, and nobody to ask. Then I found ${some[papers]} papers in the grass. / I've been out here with a ball of string since it got light. I know where every room was. I could find you the kettle with my eyes shut. / ${spare ? `I'd have got there without the one from ${said(content, spare)}, but it was company.` : "I've tried it with one fewer, whichever one, and it can't be done."} You could have left the lot. Thank you for not. / I haven't put anything back. I hope you won't mind. I think I'd sooner draw one of my own. / May I keep the door?`,
  end: "You pull the front door to behind you, and try it. It's locked, from this side. / Two bays off, out of the wind, somebody is putting up a tent.",
};
