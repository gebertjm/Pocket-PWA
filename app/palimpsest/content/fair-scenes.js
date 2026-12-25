// What is in each room of the last ground, as in scenes.js. The rooms are ones
// you know. What is new in them is that there's somebody there.
import { BELOW_SCENES } from "./below-scenes.js";
import { DEEP_SCENES } from "./deep-scenes.js";
import { THINGS } from "./epilogue.js";
import { WISHES, YOURS, secondWishes } from "./fair.js";
import { SCENES } from "./scenes.js";

const lamp = { name: "The lamp", say: "Lit. Somebody has been round before you." };
const radiator = { name: "The radiator", say: { warm: "Warm.", cold: "Cold, but nobody has complained." } };
const said = (name, say, mark) => ({ name, say, ...(mark ? { mark } : {}) });
// Something that depends on whether somebody has the room they'd like.
const for_ = (id, name, not, yes, mark) => ({ ...said(name, not, mark), cases: [{ when: WISHES.find((w) => w.id === id).when, say: yes }] });
// A room as it was, with this instead of what there was to do there.
const settled = ({ parts, ...scene }, about, changes) => ({ ...scene, about, parts: { ...Object.fromEntries(Object.entries(parts).filter(([, part]) => !part.gone).map(([key, { name, say, mark, document }]) => [key, { name, say, mark, ...(document ? { document } : {}) }])), ...(parts.radiator ? { radiator: { ...radiator, mark: parts.radiator.mark } } : {}), ...changes, lamp } });

// SPOILERS. The surveyor's own room, whichever way its plate was inked.
const yours = (plate) => ({
  about: "A new room, and nobody's coat in it but yours.",
  parts: {
    bed: {
      name: "A bed", say: "Made up, with the corner turned down. Nobody has slept in it. It isn't quite where it ought to be, and it seems to know.", mark: [0.5, 0.15],
      cases: [{ when: secondWishes(plate).find((w) => w.id === "you").when, say: "Made up, with the corner turned down. If you put your ear to the floor, you can hear somebody humming in the room below." }],
    },
    chair: said("A chair", "Drawn in one line, by somebody who has only drawn one other. Mr Wray says that he can't think where he saw it.", [0.5, 0.04]),
    box: { name: "A box by the door", keeps: "things", say: "Things you've been given, and never had anywhere to put.", mark: [0.9, 0.2] },
    ...Object.fromEntries(Object.entries(THINGS).map(([id, { name, say }]) => [id, { name, say, gone: true, mark: [["seat", "broth"].includes(id) ? 0.4 : 0.9, 0.12], cases: [{ when: { kept: id }, gone: false }] }])),
    lamp: { name: "The lamp", say: "Lit. You could read all night, if you'd left yourself anything to read." },
  },
});

export const FAIR_SCENES = {
  ...Object.fromEntries(Object.keys(YOURS).map((plate) => [plate, yours(plate)])),
  vestibule: {
    about: "The first hall again. The front door is behind you, with daylight all round the edge of it.",
    glows: true,
    parts: {
      coat: { name: "A coat on the hooks", gone: true, say: "It's yours. It's quite dry.", mark: [0.9, 0.12], cases: [{ when: { solved: "sign" }, gone: false }] },
      letter: { ...SCENES.vestibule.parts.letter, document: "fair-letter", cases: [{ when: { solved: "sign" }, document: "last-letter" }] },
      survey: {
        name: "The sheet on the desk", wishes: true, choose: "sign",
        say: "Your sheet, in violet, with a black pen laid across it. A list is pinned to the corner.",
        cases: [{ when: { solved: "sign" }, choose: null, say: "Signed, and dry. It's a good house." }],
      },
      brochure: said("A rack of leaflets", "A new one. It has today's date on it. On the back, where the plan goes, it says: Please ask."),
      flap: { name: "A patch of light on the floor", gone: true, say: "It's the shape of a letter flap. The front door is behind you, and that's daylight coming through it. It smells of cut grass, and nobody here has cut any.", accepts: "post", mark: [0.96, 0.2], cases: [{ when: { has: "pencil" }, gone: false }] },
      compass: said("A compass in the floor", "North is straight ahead. There's a chair by it for whoever gets tired of standing on it.", [0.96, 0.2]),
      lamp,
    },
  },
  passage: settled(SCENES.passage, "A corridor. There are voices at both ends of it.", {
    notice: said("A notice", "IN CASE OF FIRE, the kettle is in the Kitchen."),
    buckets: said("Fire buckets", "Three. Somebody has planted cress in the last one.", [0.95, 0.1]),
    floor: said("The floor", "Flour, going one way, and violet ink coming back.", [0.75, 0.15]),
  }),
  crossing: settled(SCENES.crossing, "Four doors. You have to wait for somebody to come through before you can.", {
    signs: said("A number over the door", "Enamel, and just polished.", [1, 0.1]),
    patch: said("A patch in the wall", "Somebody has hung a picture over it: a field, and a front door.", [0.9, 0.12]),
  }),
  furnace: settled(SCENES.furnace, "Bricks, coal and a low roar.", {
    card: said("A card nailed to the wall", "HOW TO START THE DYNAMO has been crossed out. Under it: Have a sit down."),
    furnace: said("The furnace", "Burning well. You still haven't seen anyone feed it, but this time there's a sandwich on the shovel.", [0.9, 0.3]),
  }),
  hearth: settled(DEEP_SCENES.hearth, "One high room, and the fire lit.", {
    grate: said("The hearth", "It only wanted one match.", [0.85, 0.15]),
    card: said("The mantelpiece", "Seven Christmas cards. One of them is for you."),
    settle: said("A settle", "Room for five, and two more if they're friends.", [0.9, 0.2]),
    hat: said("A nail", "The straw hat has gone. Its owner has a room to hang it in.", [0.9, 0.1]),
  }),
  lodge: settled(SCENES.lodge, "The night porter's room. The night porter is in.", {
    keys: said("The key board", "All seven hooks have a key. None of the doors are locked, but Fenn likes to know."),
    drawer: for_("fenn", "Fenn's chair", "“Don't mind me,” says somebody in two coats and a blanket. “It's only my feet.”", "Two coats and a blanket, over the back of it. “You could grow tomatoes in here,” says Fenn.", [0.9, 0.6]),
    card: said("A log book", "Today: Everybody in. Under it, for the first time: Nothing to report, and quite right too."),
  }),
  kitchen: settled(BELOW_SCENES.kitchen, "A black range, a scrubbed table, and a pot with its lid rattling.", {
    bells: said("Five bells", "Two more have been put up. They all ring at once, and nobody minds.", [0.97, 0.2]),
    card: said("A list by the bells", "Soup, for seven. Under it: eight?"),
    pot: said("The pot", "Soup. “It wants another hour,” says somebody behind you. “It always wants another hour.”", [0.9, 0.2]),
    hoist: said("A hoist in the wall", "It has been taken up with seven bowls, and come down with seven spoons.", [0.9, 0.1]),
    table: for_("pell", "The table", "Miss Pell looks at the soup, and at how far away the Boardroom is, and says nothing.", "“Four steps,” says Miss Pell, with a ladle. “It gets there hotter than it left.”", [0.15, 0.2]),
  }),
  study: settled(BELOW_SCENES.study, "Books, a desk, and a cupboard in the wall.", {
    cupboard: said("The cupboard", "Sherry, and two glasses. They have both been used. “Shut that,” says Dr Sarr, kindly.", [0.9, 0.1]),
    desk: said("The desk", "One line, on a clean sheet: Matter remembers how it was arranged. So do people, and they're worse at it.", [0.1, 0.2]),
    diary: for_("sarr", "A page on the desk", "“Too quiet,” Dr Sarr has written. “I used to be able to hear the passage.”", "“Fenn, 9.05. Lorne, 9.10, and humming. Hale, 9.12, in his socks,” Dr Sarr has written. It goes on like that, very contentedly.", [0.9, 0.1]),
    chair: said("An armchair", "Warm. She has only just got up to let you look.", [0.85, 0.15]),
  }),
  boardroom: settled(BELOW_SCENES.boardroom, "A long table, and everybody late for it but you.", {
    table: said("The table", "Seven places, all laid the right way round, except for one that's laid the right way round for Mr Wray.", [0.9, 0.2]),
    panel: said("The panelling", "Oak. You knock, from habit. From the other side, somebody knocks back.", [0.5, 0.3]),
    seal: said("A seal on a stand", "It shows a door, standing open.", [0.9, 0.15]),
    portraits: said("Five portraits", "The five Trustees. Somebody has tucked a postcard into one of the frames: a beach, and five deckchairs.", [0.9, 0.1]),
    windows: said("The windows", "In the glass the table looks full. You look round, to be sure.", [0.12, 0.3]),
  }),
  parlour: settled(DEEP_SCENES.parlour, "Five armchairs, and somebody's knitting.", {
    chairs: said("The armchairs", "“Take any of them,” somebody calls from the next room. The nearest one fits you exactly.", [0.85, 0.2]),
    minutes: said("A minute book", "Resolved, that there be no more minutes.", [0.9, 0.1]),
  }),
  music: settled(BELOW_SCENES.music, "A piano against the far wall, and the lid up.", {
    piano: said("The piano", "The tune, played with the left hand. This time there's another hand to play the top of it.", [0.85, 0.15]),
    stand: said("A music stand", "Ruled in squares. Somebody has laid three rooms on it, for practice.", [0.9, 0.1]),
    chairs: said("Six chairs", "And one at the piano. That's everybody.", [0.9, 0.15]),
    programme: said("A programme", "The same tune, seven times, and then tea.", [0.9, 0.1]),
  }),
  drawing: settled(SCENES.drawing, "Mr Wray's office. The windows are behind you.", {
    rules: said("A list pinned to the wall", "OFFICE RULES. All but one have been crossed out. Draw it first."),
    chest: said("A plan chest", "All the drawers are open, and all of them are numbered.", [0.9, 0.12]),
    register: for_("wray", "Mr Wray's table", "Mr Wray is holding a sheet up to the lamp. “I can't tell if it's a line or a hair,” he says.", "Mr Wray is drawing in full sun, with his tongue between his teeth. There's nothing beside him to copy.", [0.12, 0.2]),
    paperweight: said("A paperweight", "A small brass house. You notice that there's a light on in it.", [0.85, 0.15]),
    square: said("A set square", "Being used to butter toast.", [0.85, 0.3]),
  }),
  field: settled(DEEP_SCENES.field, "A trestle, a stool, and a pair of muddy boots by the door.", {
    book: said("A field book", "New. The first page says: Measured the house. It has moved since yesterday, but only to be comfortable.", [0.9, 0.1]),
    canvas: said("Some canvas", "The tent. Somebody has cut it up for aprons.", [0.85, 0.2]),
  }),
  darkroom: settled(SCENES.darkroom, "Hardly wider than your arms. The door is behind you.", {
    line: said("A line with pegs", "Seven prints, drying. In each of them somebody is laughing at whoever held the camera.", [0.97, 0.3]),
    clock: said("A clock", "Its hands glow. It's twenty past something, and going."),
    trays: for_("ellery", "Three trays", "“Shut the door!” says Dr Ellery. It is shut. The light is getting in all the same, and the paper has gone grey.", "A face is coming up in the nearest one. “There you are,” says Dr Ellery, to one of you.", [0.93, 0.2]),
  }),
  twelfth: settled(SCENES.twelfth, "A desk, a stool, one tall window. Mr Hale has got up to give you the stool.", {
    view: for_("hale", "What's outside", "Bricks. Mr Hale is being very nice about it.", "The snow has gone. The field is quite green, and there's a camera on its legs in it, with somebody behind it, waving.", [0.9, 0.1]),
    sand: said("Two trays of sand", "Somebody has drawn a line in one of them, and somebody else has drawn a cat in the other.", [0.95, 0.1]),
    supper: said("A supper tray", "Empty, and a note on it: Come and have it with us. He has.", [0.9, 0.15]),
    table: said("A name plate", "XII. L. HALE. He hasn't put it up yet. He keeps picking it up to look at it.", [0.62, 0.12]),
    note: said("A note pinned beside it", "In Dr Sarr's hand: Supper at eight. That is not a request.", [0.2, 0.2]),
    pen: said("A pen and a bottle", "The violet has all been used. Mr Hale has written on the label: Good.", [0.9, 0.1]),
  }),
  middle: settled(DEEP_SCENES.middle, "A narrow room with a door in every wall, and somebody at home.", {
    bed: for_("lorne", "A bed", "A proper one. Miss Lorne is sitting on it with her hat on, looking at a door that has nothing behind it.", "A proper one, with a patchwork cover: every room you've ever laid. Miss Lorne has gone to see who's in the next one.", [0.9, 0.15]),
    line: said("Pictures on a line", "Rooms, very small and very neat. Under each is somebody's name. The newest says: Me.", [0.95, 0.15]),
    cup: said("Two cups", "One of them is for you.", [0.9, 0.1]),
    coat: said("A nail in the wall", "There's a straw hat on it.", [0.9, 0.1]),
  }),
};

// What is different in the second house. (ALSO_OVER in epilogue.js has the rest.)
const { vestibule } = FAIR_SCENES;
export const OVER_FAIR_SCENES = {
  ...FAIR_SCENES,
  vestibule: {
    ...vestibule,
    parts: {
      ...vestibule.parts,
      letter: { ...vestibule.parts.letter, document: "last-letter", cases: [{ when: { solved: "sign" }, document: "second-letter" }] },
      survey: {
        ...vestibule.parts.survey,
        say: "Another sheet, in violet, and the last one showing through it. The list is pinned to the corner. There's a line on it that wasn't there before, in your own hand.",
        cases: [{ when: { solved: "sign" }, choose: null, say: "Signed, and dry. There are two good houses now, and one of them is holding the other up." }],
      },
    },
  },
};
