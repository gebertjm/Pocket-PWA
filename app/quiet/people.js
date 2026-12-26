// The people of Tolling. `label` is said at their window, `name` afterwards.
// Somebody with `two` only hears two sounds at once, and it says why.
// The dog has no needs: she barks at what wakes her.
const one = (name, label) => ({ name, label, many: false });

export const PEOPLE = {
  bram: one("Bram", "Bram the baker"),
  ines: one("Ines", "Ines the night nurse"),
  twins: { name: "the Pell twins", label: "The Pell twins", many: true },
  lorne: one("Miss Lorne", "Miss Lorne the teacher"),
  osk: one("Osk", "Osk the cobbler"),
  posy: one("Posy", "Posy the postwoman"),
  teale: one("Mr Teale", "Mr Teale the tailor"),
  dunnock: one("Dunnock", "Dunnock the watchman"),
  hettie: one("Hettie", "Hettie the midwife"),
  abel: one("Abel", "Abel the printer"),
  harrow: { ...one("Harrow", "Harrow the sexton"), two: "Hard of hearing" },
  goss: { ...one("Goss", "Goss the coalman"), two: "A heavy sleeper" },
  marls: { name: "the Marl brothers", label: "The Marl brothers", many: true, two: "Heavy sleepers" },
  wick: one("Wick", "Wick the lamplighter"),
  sedge: one("Sedge", "Sedge the clerk"),
  tam: one("Tam", "Tam the ferryman"),
  quill: one("Quill", "Quill the signaller"),
  mabb: one("Mabb", "Mabb from the quarry"),
  pell: { ...one("Mrs Pell", "Mrs Pell, the twins’ mother"), two: "Four years behind on sleep" },
  council: { ...one("Sedge", "Sedge the clerk"), two: "Has to be told everything twice" },
  button: { ...one("Button", "Button, Tam’s dog"), dog: true },
};
