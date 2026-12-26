// What the clerk wrote in the almanac, years before the story: a line for each
// person, asleep and awake, and one for afterwards. Whoever is about that night
// decides which. No page gives anything away: they are all long ago.
const LINES = {
  bram: { z: ["Bram has dough rising, and means to sleep until it has.", "Bram baked all yesterday for a wedding. He’s abed, and it had better stay quiet."], a: ["Bram is up with the first batch.", "Bram is trying a new loaf, and it has to come out on the hour."] },
  ines: { z: ["Ines is off shift for once, and nobody’s to tell her the time.", "Ines did three nights running. Tonight she sleeps."], a: ["Ines has medicine to give on the stroke.", "Ines is sitting with a fever, and counts the hours by the clock."] },
  twins: { z: ["The Pell twins went off at last. So did their mother, in the chair.", "The Pell twins are asleep, both at once, and the council would like it noted."], a: [] },
  lorne: { z: ["Miss Lorne has thirty children in the morning, and needs her sleep.", "Miss Lorne marked until ten, and turned in."], a: ["Miss Lorne is up with the end-of-term reports.", "Miss Lorne is looking at the stars for a lesson, and writes down when."] },
  osk: { z: ["Osk hammered until dark, and it’s his turn for some peace.", "Osk is asleep over the shop, among the boots."], a: ["Osk has a pair to finish by the morning.", "Osk is up late with a stubborn heel."] },
  posy: { z: ["Posy starts her round at five, so she’s abed by nine.", "Posy walked eleven miles today with other people’s letters. Let her be."], a: ["Posy is up sorting, with the late post still to come.", "Posy has a letter that says “by midnight”, and she means to see to it."] },
  teale: { z: ["Mr Teale has put his needles away, and himself after them.", "Mr Teale is asleep under a coat that isn’t paid for."], a: ["Mr Teale has a suit to finish for a man who’s being buried in it.", "Mr Teale is sewing by lamplight, and stops when the hour says so."] },
  dunnock: { z: ["Dunnock has the night off. He has written it down.", "Dunnock is asleep, which isn’t like him, and is allowed."], a: ["Dunnock is on watch, and logs every stroke.", "Dunnock will be at his post. He’d like it known that he always is."] },
  hettie: { z: ["Hettie was up for two births this week, and is asleep before a third.", "Hettie has gone to bed with her boots by the door."], a: ["Hettie is out on a call, and has to count by something.", "Hettie is waiting on a baby who’s in no hurry."] },
  abel: { z: ["Abel got the paper out early, and has gone to bed on the strength of it.", "Abel is asleep. There’s no news."], a: ["Abel goes to press on the stroke.", "Abel is up, waiting for something to happen before the front page does."] },
  harrow: { z: [], a: ["Harrow winds the clock, and can’t hear it. Two sounds together will reach him.", "Harrow is up with the clock. He’ll need two sounds at once, or none of it counts."] },
  goss: { z: ["Goss carried coal all day. One sound won’t wake him, and two will.", "Goss sleeps like his own sacks. Mind that he isn’t rung at twice over."], a: [] },
  marls: { z: ["The Marl brothers are asleep, both of them. One sound won’t do it. Two would.", "The Marl brothers snore in time. Only two sounds at once would stop them."], a: [] },
  wick: { z: ["Wick lit the last lamp at eight, and is asleep under it.", "Wick has a cold, and has been sent to bed."], a: ["Wick is seeing to the lamps, and keeps time by the clock.", "Wick is out with his ladder."] },
  sedge: { z: ["The clerk will be asleep, and would like that minuted.", "The clerk has gone to bed with the by-laws."], a: [] },
  tam: { z: ["Tam says that the river can look after itself for one night.", "Tam is asleep with the window open, as he likes to be."], a: ["Tam has a late crossing.", "Tam is up mending a net, and wants to know when to stop."] },
  quill: { z: ["Quill is off duty, and has drawn the blind.", "Quill has slept badly all week, and has asked in writing for one good night."], a: ["Quill is in the signal box, with his book open.", "Quill has a late train, or thinks that he has."] },
  mabb: { z: ["Mabb has been breaking stone since six, and is fast asleep.", "Mabb came over for the market, and stayed the night."], a: ["Mabb is up. She says that she likes the company of a clock.", "Mabb has an early start, and isn’t risking bed."] },
  pell: { z: ["Mrs Pell has got off to sleep, and one sound won’t undo it. Two might.", "Mrs Pell is asleep on her feet, and by now perhaps lying down. It would take two sounds at once."], a: [] },
  council: { z: [], a: ["The clerk is up late, and has to be told everything twice, at the same time.", "The clerk is still at the minutes. One sound won’t get through to anybody in minutes."] },
};
const WALKS = {
  wick: "Wick is on his round, and the hour has to catch him up.", posy: "Posy is out with a late letter, and needs the hour wherever she’s got to.", dunnock: "Dunnock is walking his beat, and logs the hour as it finds him.",
  sedge: "The clerk has been seen walking about, asleep, and would sooner not be woken in the street.", teale: "Mr Teale walks in his sleep when there’s a big order on. Nothing should catch up with him.", abel: "Abel is asleep, and out looking for a story all the same. Let him look.",
};
const DOG = ["The ferryman’s dog is about. She barks once, if she hears anything first.", "Button is minding somebody’s step tonight. One sound, one bark.", "Button has opinions about bells, and gives them once.", "The dog will be where the dog likes. She counts as a low sound."];
// Whole nights, for the end of each month.
const NIGHTS = {
  January: "That’s January, and it felt like two of them. Eleven, one and three, please, with the same bells in the same towers.",
  February: "The last night of the shortest month, and it still has all its hours. The council needs three of them.",
  March: "The end of the quarter. The council has to count everything it owns, and it’ll take until three.",
  April: "Tomorrow’s the May fair. Some of them will be up to get ready for it, and some to get ready for bed.",
  May: "The nights are getting shorter, says the council, and asks for three hours of this one.",
  June: "There’s hardly any dark left, so it had better be good. Eleven, one and three.",
  July: "It’s too hot to sleep. They’d like to anyway, in turns, from eleven until three.",
  August: "The harvest is in, and they’ve all got different ideas about bed. Three hours, one lot of bells.",
  September: "The lamps come out tomorrow. Tonight is the last of the summer, at eleven, one and three.",
  October: "The last night of October. If anybody knocks, it’s only the neighbours. Eleven, one and three.",
  November: "A month of fog, and here’s the end of it. Hang the bells once, and they’ll have to do until three.",
  December: "The last night of the year. The council would like it to go quietly for some of us, at eleven, at one and at three.",
};
const LEAP = "This night only comes round one year in four, and the council nearly forgot to write it down.";
const AFTER = [
  "Quiet where it should be. It’s been written down.", "Nobody complained, which the council takes as praise.", "They slept, and they didn’t, and it was the right ones.", "The council has turned the page.",
  "A good night. There’s no line for that on the form, so it’s in the margin.", "Mrs Vane went home by the back lane, with her bells wrapped in a shawl.", "There was a jar of something on the bell-hanger’s step in the morning.", "Nothing to report. The council has reported it.",
  "Somebody drew a small bell beside this one, and nobody has owned up.", "The clerk has written “very nice”, and crossed it out, and written “satisfactory”.", "There’s a ring here from somebody’s cup. Under it, all was well.", "It’s in the almanac now, so it’ll have to have happened.",
  "All present and correct, and most of it asleep.", "The council slept through this one. That’s how it knows.", "Paid: one bell-hanger, one night.", "The rest of this page is a shopping list.",
];

// Whoever is out of the ordinary, the dog, and somebody from the other side.
function about({ houses }, n) {
  const people = houses.filter((h) => !h.dog);
  const pick = (list) => list[n % list.length];
  const one = people.find((h) => h.walk) ?? people.find((h) => h.two) ?? pick(people.filter((h) => h.asleep));
  return [one, ...houses.filter((h) => h.dog), pick(people.filter((h) => h.asleep !== one.asleep))];
}

export function slipFor(town) {
  const [day, month] = town.name.split(" ");
  const n = Number(day) * 7 + month.length * 3 + month.charCodeAt(1);
  const say = ({ id, asleep, walk }) => { const all = walk ? [WALKS[id]] : LINES[id][asleep ? "z" : "a"]; return all[n % all.length]; };
  const lines = town.hours ? [NIGHTS[month]] : about(town, n).map((x) => (x.dog ? DOG[n % DOG.length] : say(x)));
  if (town.id === "d-0229") lines.unshift(LEAP);
  return { date: "From the almanac", slip: lines.join(" "), after: AFTER[(n * 5 + Number(day)) % AFTER.length] };
}
