// SPOILERS. The words of Bare Ground that aren't in the app yet, which are those of the
// end. " / " is a new paragraph, as in the game's own documents. None of it mentions
// the epilogue, or anything that would make somebody look for it.
export const LETTER = "To the Surveyor. / I have copied your house. For once I was asked to. It's the best thing that I ever copied, and I want it taken down. / Only the copy. The house stays where it is, with the kettle on. / Somebody has written to us. They have a field, and some paper, and nobody to tell them anything. We thought they might start with yours. / So take my copy down, and leave them enough to find where every room was. It'll have to be papers: each room has left one, to say what was through its doors. The grass will be black where the fire was, and that's all it will tell them. / Don't leave the lot. They'd only copy it, and I know where that gets you. / We shall each see our own room out, and be home for supper. / C. Wray";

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
