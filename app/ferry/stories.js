// The regulars: one passenger at each landing whose story moves on by a part each time
// they're brought ashore. Theirs is whoever boards first of that landing's kind in a night.
// Each has as many parts as save.js says (PARTS), and none depends on another having been read.
export const REGULARS = {
  home: { kind: "clerk", name: "Mr Pym", parts: [
    "Mr Pym counts the estuary’s lamps every night, for the Office of Lamps. He writes the number on a form, in triplicate, and gives you a copy. You have nowhere to put it.",
    "Mr Pym’s form has a box for remarks. In eleven years he has never had one. He looks at you, and at the water, and puts the cap back on his pen.",
    "Mr Pym wrote to the Office to ask what happens to the forms. He has had an answer. It was a form.",
    "Mr Pym forgot to count tonight. Somebody was humming, he explains, and then it was the other side. He has put down “several”, and feels terrible about it.",
    "Mr Pym hands you tonight’s form. In the box for remarks he has written, very small, “Nice evening.” He would like you to keep the original.",
  ] },
  mill: { kind: "baker", name: "Bettany", parts: [
    "Bettany bakes all day and crosses all night, with a basket for the other side. The basket is lighter every time somebody boards. She can’t help it. They looked hungry.",
    "One customer sends every loaf back with a note. Tonight’s says “Too round.” Bettany has read it four times. “He isn’t wrong,” she says.",
    "Bettany’s loaf was square tonight. The note said “Now it’s a brick.” She hums the whole way home. Nobody else has ever noticed her corners.",
    "The notes have stopped. So Bettany took a loaf round herself. It was a very small house, she says, with a great many baking tins in it, all of them clean.",
    "He was a baker too, until his hands stopped. Now he comes to Mill Stairs on Thursdays to sit by the oven and complain. Bettany has bought him a chair. He says it’s too round.",
  ] },
  yard: { kind: "pilot", name: "Captain Merrin", parts: [
    "Captain Merrin has retired. She tells you so as she comes aboard, and again as she moves your lantern an inch to the left. The boat does sit better.",
    "There’s a boat in the yard under a sheet. The captain has been building it for nine years. “It isn’t finished,” she says, before you’ve asked.",
    "You ask what’s left to do on the captain’s boat. She thinks about it as far as the middle of the estuary. “A name,” she says.",
    "The captain has sailed every sea there is, in other people’s boats. If this one leaks, she says, it will be her that leaks. Then she tightens something under your seat.",
    "The sheet is off and the boat is in the water. It leaks a little. She has named it Nearly, and you’ve never seen anybody so happy to be bailing.",
  ] },
  rock: { kind: "hermit", name: "Brother Ansel", parts: [
    "Brother Ansel lives on the rock to be alone. He’d like the seats beside him kept free, please. It’s nothing personal. That’s the point of it.",
    "So many people climb the rock to ask Brother Ansel how to be alone that he has had to put up a bench for the queue.",
    "Brother Ansel has a sign to paint on the way over. It’s going to say GO AWAY. He asks everybody aboard what they think of the lettering.",
    "Nobody came today, so the sign works. Brother Ansel tells you all about it, and about the weather, and about a gull he knows, the whole way across.",
    "Brother Ansel has turned the sign round. This side says TUESDAYS. “Only the one day,” he says. He has also bought eleven cups.",
  ] },
  light: { kind: "reporter", name: "Tilda Marsh", parts: [
    "Tilda Marsh writes the Estuary Echo. It comes out on Fridays, and nothing has happened since spring. She asks everybody aboard for their name and how it’s spelled.",
    "Tilda has her story at last. Somebody is going about lighting the old lamps, and nobody has seen who. Did you notice anything? She waits, and then writes down “boat”.",
    "Tilda has a list of suspects. The clerk is on it, and so is a goose. You aren’t. “You’re always out on the water when it happens,” she says.",
    "Tilda followed the lamp oil. It was paid for in small coins, a great many of them, all slightly damp. She looks at your purse for some time, and then at the sea.",
    "The Echo is out. LAMPS LIT, it says. WE KNOW WHO. WE’RE NOT SAYING. Under that there’s a drawing of a small boat. She has made it look very level.",
  ] },
  sands: { kind: "child", name: "Juno", parts: [
    "Juno is seven, and isn’t tired. Juno has to sit at the side, because the middle hasn’t got any sea in it.",
    "Juno is counting seals. There are four. One of them is a rock, but Juno says it’s trying.",
    "Juno has brought the rock a fish.",
    "There were five seals tonight, and Juno counted them twice. You went the long way round to be sure. Nobody aboard said a word about the time.",
    "Juno slept the whole way, so you counted instead. There were six. You included the rock.",
  ] },
  eel: { kind: "fisher", name: "Old Corrie", parts: [
    "Old Corrie has fished Eel Bank for forty years without catching an eel. The water in your boat looks promising, so that’s where the line goes.",
    "“It’s the bait,” says Corrie. Tonight it’s cheese. There’s a good deal of cheese in the bottom of your boat now, and no eel.",
    "Corrie has a photograph of a very big eel. It’s somebody else’s. “But the same water,” says Corrie, and puts it away with care.",
    "Something took Corrie’s line tonight, in your boat, in two inches of water. They looked at each other for a while, says Corrie. Then it left.",
    "Corrie caught it. It was as long as a spoon, and everybody aboard shook hands. Then it went back over the side. Corrie would like to have something to do tomorrow.",
  ] },
  fair: { kind: "balloonist", name: "Madame Vesper", parts: [
    "Madame Vesper’s balloons pull up about as hard as she pulls down. She sits very straight and keeps one hand on the seat. “Habit,” she says.",
    "Madame Vesper used to go up every evening, with a basket and a band. Then the lamps went out, one by one, and she couldn’t see where to come down.",
    "Madame Vesper let one balloon go tonight, to see. You both watched until it was a star, and for a while after that, in case it was only a star.",
    "Madame Vesper is mending the basket. There’s room in it for two. She mentions this to you, and then to the rope, and then to you again.",
    "Madame Vesper went up tonight, and came down where she meant to. From up there it’s a path of lamps, she says, with one small light going back and forth along it. That’s you.",
  ] },
  isle: { kind: "cat", name: "The cat", parts: [
    "The cat comes aboard as if it had ordered the boat. There’s a name on its collar, but it won’t let you read it.",
    "On the far side somebody calls the cat Duchess, and it goes in to its supper.",
    "On this side somebody calls the cat Admiral, and it goes in to its supper. It has the timetable worked out better than you have.",
    "There’s a notice on one quay about a missing Duchess, and a notice on the other about a missing Admiral. The cat is asleep on your coat.",
    "You brought the two of them over on one boat and sat them side by side, and the cat sat on both. They’ve agreed to share. The collar turned out to say FERRY.",
  ] },
};

// When the last lamp is lit.
export const ENDING = [
  "The last lamp catches, and there’s the estuary again, all of it, right down to the sea.",
  "Nobody arranged it, but they’ve all come down to the boat. Mr Pym counts the lamps, and then counts them again, and there’s no form for it. Somebody has brought buns. The cat has the best seat.",
  "For once there’s nobody left on the quay. You could cast off. There’s no hurry.",
];
export const AFTER = "The boat still sails every night, from any landing you like.";

// Whether this landing's regular is on the boat that has just landed: the first of their kind
// to board all night. Their boat may have been an earlier one, or lost.
export function regularAboard(g) {
  const { kind } = REGULARS[g.from];
  const before = g.at - g.boat.who.length;
  return !g.queue.slice(0, before).includes(kind) && g.boat.who.some((p) => p.kind === kind);
}
