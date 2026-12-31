// People who speak as a flock does: a real language for each habit, told once the crate
// has gone. Everything here is in docs/stopover/README.md with where it was checked.
const SIDES = {
  want: ["English puts “want” before the thing too: “want a seed”.", "Japanese puts it last too: “ringo ga hoshii” is “apple, wanted”."],
  num: ["English puts numbers first too: “two books”.", "Swahili puts them after too: “vitabu viwili” is “books two”."],
  size: ["Mandarin puts sizes first too: “dà yú” is “big fish”.", "Spanish mostly puts them after too: “casa grande” is “house big”."],
  not: ["English puts “not” first too: “not a seed”.", "Japanese puts it after too: “ringo ja nai” is “apple, not”."],
};
const JOINED = {
  size: "Italian does it with endings: “gattino” is a little cat, and “gattone” a big one.",
  not: "Turkish does it with an ending: “şeker” is sugar, and “şekersiz” is without sugar.",
};
const COUNTING = {
  words: "Most languages have a word for each small number, as English does.",
  twice: "Indonesian says a thing twice for more than one: “buku” is a book, and “buku-buku” is books.",
  adding: "The Gumulgal people of the Torres Strait counted this way: “urapon” was one, “ukasar” two, “ukasar-urapon” three and “ukasar-ukasar” four.",
  kind: "Japanese counts by the kind of thing: two sheets of paper are “ni-mai”, and two bottles “ni-hon”.",
};

const DEEP = {
  manners: ["Japanese has it in its verbs: “taberu” and “tabemasu” are both “eat”, and the second is polite."],
  shore: ["English does this: a “tap” in Britain is a “faucet” in America, and it’s the same tap."],
  mine: ["English puts them first too: “my book”.", "Swahili puts them after too: “kitabu changu” is “book my”."],
  liar: ["No grammar stops a lie, though some ask how you know. Turkish “geldi” is “it came”, and “gelmiş” is “it came, so I hear”."],
  match: ["Spanish does it too: “libro rojo” is a red book, and “casa roja” a red house."],
  built: ["German does it too: a glove is “Handschuh”, hand shoe, and a thimble “Fingerhut”, finger hat."],
};
export const deepKin = (trait, habits) => DEEP[trait][trait === "mine" && habits.own ? 1 : 0];

// One for each line of habitsOf (words.js), in the same order.
export const kinOf = ({ join, count, ...habits }) => [...["want", "num", "size", "not"].map((k) => (join === k ? JOINED[k] : SIDES[k][Number(habits[k])])), COUNTING[count]];
