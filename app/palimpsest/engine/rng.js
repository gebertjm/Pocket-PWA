// Seeds and random streams. An expedition has one seed, and each use of chance
// draws from its own named stream, so adding a draw to one never moves another.

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // no 0/O, 1/I/L
export const SEED_LENGTH = 6;

// Reads a seed as typed; null if it isn't one.
export function cleanSeed(text) {
  const s = String(text ?? "").toUpperCase().replace(/[\s-]/g, "");
  return s.length === SEED_LENGTH && [...s].every((c) => ALPHABET.includes(c)) ? s : null;
}

// A seed from any whole number.
export function seedFrom(n) {
  let v = Math.floor(Math.abs(n)) % ALPHABET.length ** SEED_LENGTH;
  let s = "";
  for (let i = 0; i < SEED_LENGTH; i++) {
    s = ALPHABET[v % ALPHABET.length] + s;
    v = Math.floor(v / ALPHABET.length);
  }
  return s;
}

function hash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

// mulberry32: a function giving numbers in [0, 1).
export function stream(seed, name) {
  let a = hash(`${name}:${seed}`);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, next) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
