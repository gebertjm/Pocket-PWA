// SPOILERS. The end of Bare Ground: a copy of the player's own house (its rules are in
// engine/bare-end.js, and it's shown by ui/bare-end.js).
export const OWN = {
  name: "Your house",
  short: "Yours",
  about: "This is Mr Wray's copy of the house you signed. The house itself stays as it is.",
  letter: {
    title: "A letter from Mr Wray",
    lines: [
      "To the Surveyor.",
      "I have copied your house. For once I was asked to. It's the best thing that I ever copied, and I want it taken down.",
      "Only the copy. The house stays where it is, with the kettle on.",
      "Somebody has written to us. They have a field, and some paper, and nobody to tell them anything. We thought they might start with yours.",
      "So take my copy down, and leave them enough to find where every room was. It'll have to be papers: each room has left one, to say what was through its doors. The grass will be black where the fire was, and that's all it will tell them.",
      "Don't leave the lot. They'd only copy it, and I know where that gets you.",
      "We shall each see our own room out, and be home for supper.",
      "C. Wray",
    ],
  },
  // What Miss Lorne asks for now. It was a room behind each of her doors.
  last: "one thing more: to be the last of the seven out",
  // Each is said by itself after one of the first lifts, as in the first building.
  how: [
    "Take it down as you did the others: a room that you can walk to, if you can still walk to all the rest without it. Nothing has a last job here, and nobody is counting the weather.",
    "A letter on the plan says whose room it is. It's filled in for as long as they have what they asked for, and if it's still so when the room goes, they leave glad.",
    "Miss Lorne asked for a room behind each of her doors. Now she'd like to be the last of the seven out.",
  ],
  // Each of the seven leaves when their room does. `glad`: what they had asked for
  // was still so. The two who asked for daylight have it to the end, whatever goes.
  leave: {
    lorne: { glad: "Miss Lorne opens all four of her doors, one after another. There's nobody behind any of them. “Good,” she says. “That's everyone.”", else: "Miss Lorne gets as far as the step, and sits down on it. “You go on,” she says. “I like to see everybody out.”" },
    sarr: { glad: "Dr Sarr hears somebody go by in the Passage, and knows who it is. She takes the sherry.", else: "Dr Sarr listens at the wall, and there's no Passage behind it to hear. “I'd have liked to know who was about,” she says. She takes the sherry." },
    hale: { glad: "Mr Hale waves to you from his window. Then he thinks to look round, and comes out by the door." },
    ellery: { glad: "Dr Ellery brings out her last print, still wet. It's a very good picture of a field.", else: "There's light all round Dr Ellery's door. She holds up the plate and looks at it. “That was going to be the dark,” she says. “Never mind.”" },
    fenn: { glad: "Fenn warms his hands a last time, front and back, and hangs up the keys.", else: "Fenn has his coat on already. “It was warm,” he says. “I've that to go on with.”" },
    pell: { glad: "Miss Pell hands the pot through to the Boardroom, and goes round after it.", else: "Miss Pell comes out with the pot in both hands, and no table to put it on. You all have some on the step." },
    wray: { glad: "Mr Wray blots the last line, by the window. He has smeared it with his sleeve, as he always does, and he leaves it." },
  },
  down: "Nothing is left of it but the front door, and a paper from every room. Now to choose which of them to leave.",
  papers: [
    "A paper says what was through each of a room's doors: another room, the wall of one, or grass. Past the edge of the field is grass too. Tap a room to read what it left.",
    "Whoever comes next will know which rooms there were, and have a plate for each, so they'll know its shape and where its doors go. They'll see the front door, with a name over each door of the Vestibule, and where the grass is black.",
    "They peg out a room when there's only one place where it could have been. They never guess. If nothing is certain they ask what would happen if it were there, and strike that out if it leaves another room with nowhere to be.",
  ],
  cutting: "A doorway that you cut yourself isn't on any plate. A paper says nothing of it, or calls it a wall.",
  done: "They have pegged out every room with string. They walk in at the front door, turn, and go through the whole house without once looking down.",
  end: "You pull the front door to behind you, and try it. It's locked, from this side. Two bays off, out of the wind, somebody is putting up a tent.",
};
