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

// One for each line of habitsOf (words.js), in the same order.
export const kinOf = ({ join, count, ...habits }) => [...["want", "num", "size", "not"].map((k) => (join === k ? JOINED[k] : SIDES[k][Number(habits[k])])), COUNTING[count]];
