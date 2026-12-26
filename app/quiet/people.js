// The people of Tolling. `label` is said at their window, `name` afterwards.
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
};
