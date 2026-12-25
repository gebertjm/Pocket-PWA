// How The Palimpsest is put together: what may import what, its size, its
// colours, and a quick look at the balance.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CONTENT } from "../../app/palimpsest/content/index.js";
import { parseHex } from "../../app/themes.js";
import { playMany } from "../../scripts/palimpsest-bots.mjs";

const app = fileURLToPath(new URL("../../app/", import.meta.url));
const files = readdirSync(`${app}palimpsest`, { recursive: true }).map(String).filter((f) => statSync(`${app}palimpsest/${f}`).isFile());
const read = (f) => readFileSync(`${app}${f}`, "utf8");

test("the engine imports only the engine, and knows no screen, clock or chance of its own", () => {
  const engine = files.filter((f) => f.startsWith("engine/"));
  assert.ok(engine.length >= 5);
  for (const f of engine) {
    const code = read(`palimpsest/${f}`).replace(/\/\/.*$/gm, "");
    for (const [, from] of code.matchAll(/from "([^"]+)"/g)) assert.match(from, /^\.\/[a-z]+\.js$/, `${f} imports ${from}`);
    assert.doesNotMatch(code, /\b(document|window|localStorage|Date|performance|crypto)\b|Math\.random/, f);
  }
});

test("app.js loads the game only when it's opened", () => {
  const code = read("app.js");
  assert.doesNotMatch(code, /^import .*palimpsest/m);
  assert.match(code, /import\("\.\/palimpsest\/main\.js"\)/);
  assert.doesNotMatch(read("index.html"), /palimpsest\.css/);
});

test("the game stays within its 400 KB", () => {
  const size = files.reduce((n, f) => n + statSync(`${app}palimpsest/${f}`).size, 0);
  assert.ok(size < 400_000, `${size} bytes`);
});

test("plates are sound: joined-up cells, openings on outside walls, one number each", () => {
  const all = Object.entries(CONTENT.plates);
  assert.equal(all.filter(([, p]) => !p.lost).length, 11);
  assert.equal(all.reduce((n, [, p]) => n + p.copies, 0), 15);
  assert.equal(new Set(all.map(([, p]) => p.number)).size, all.length);
  for (const [id, p] of all) if (p.lost) assert.equal(p.copies, 0, id);
  const step = { N: [0, 1], E: [1, 0], S: [0, -1], W: [-1, 0] };
  for (const [id, p] of all) {
    assert.ok(p.doors.length || p.lost, id);
    if (p.department) assert.ok(CONTENT.departments[p.department], id);
    const cells = new Set(p.cells.map(String));
    const openings = [...p.doors, ...p.windows];
    assert.equal(new Set(openings.map(String)).size, openings.length, `${id}: one opening to a wall`);
    for (const [cell, side] of openings) {
      const [x, y] = p.cells[cell];
      assert.ok(!cells.has(String([x + step[side][0], y + step[side][1]])), `${id}: ${cell}${side} is an outside wall`);
    }
  }
});

test("rooms and documents fit together", () => {
  const main = read("palimpsest/main.js");
  const opened = new Set();
  for (const [plate, scene] of Object.entries(CONTENT.scenes)) {
    assert.ok(CONTENT.plates[plate], plate);
    assert.ok(files.includes(`scenes/${plate}.js`) && main.includes(`./scenes/${plate}.js`), `${plate} has a drawing`);
    const drawing = read(`palimpsest/scenes/${plate}.js`);
    assert.ok(drawing.length < 20_000, `${plate}: ${drawing.length} bytes`);
    for (const [key, part] of Object.entries(scene.parts)) {
      assert.ok(drawing.includes(`"data-part": "${key}"`), `${plate}: ${key} is drawn`);
      assert.ok(part.name && [part.document, part.say, part.board].filter(Boolean).length === 1, `${plate}: ${key} has words, a document or a board`);
      for (const p of [part, ...(part.cases || [])]) for (const id of [p.document, p.reads].filter(Boolean)) opened.add(id);
    }
    // A door or window the drawing leaves out must be one behind the player.
    const { doors, windows } = CONTENT.plates[plate];
    const drawn = (kind, list) => list.filter((_, i) => drawing.includes(`"${kind}-${i}"`)).length;
    assert.ok(drawn("door", doors) >= doors.length - 1, `${plate}: its doors are drawn`);
    // Every drawing looks north, so a window to the south is behind the player.
    assert.equal(drawn("window", windows), windows.filter(([, side]) => side !== "S").length, `${plate}: its windows are drawn`);
  }
  const pictures = read("palimpsest/scenes/pictures.js");
  for (const p of Object.values(CONTENT.puzzles)) for (const id of p.order || p.place || p.form ? p.give || [] : p.steps.flatMap((s) => s.give || [])) opened.add(id);
  for (const [id, doc] of Object.entries(CONTENT.documents)) {
    assert.ok(opened.has(id), `${id} can be found`);
    assert.ok(doc.lines.join(" ").split(/\s+/).length <= 120, `${id} is short`);
    if (doc.picture) assert.ok(pictures.includes(`function ${doc.picture}(`), `${id}: ${doc.picture} is drawn`);
  }
});

test("the journal can't know anything the player doesn't", () => {
  const imports = (file) => [...read(`palimpsest/${file}`).matchAll(/(?:from|import\() ?"([^"]+)"/g)].map((m) => m[1].split("/").at(-1)).sort();
  assert.deepEqual(imports("journal.js"), []);
  assert.deepEqual(imports("ui/journal.js"), ["document.js", "dom.js", "journal.js", "plan.js", "trestle.js"]);
  assert.deepEqual(imports("ui/document.js"), ["dom.js", "pictures.js"]);
  assert.deepEqual(imports("trestle.js"), ["grid.js"]);
  assert.deepEqual(imports("ui/trestle.js"), ["dom.js", "grid.js", "plan.js", "trestle.js", "words.js"]);
  for (const file of ["trestle.js", "ui/trestle.js", "ui/journal.js", "ui/document.js", "ui/plan.js", "journal.js"]) assert.doesNotMatch(read(`palimpsest/${file}`), /truth/i, file);
  // It is handed a few parts of the content, by name.
  const given = read("palimpsest/main.js").match(/openJournal\(\{ ([^}]+) \}/)[1].split(", ").sort();
  assert.deepEqual(given, ["documents", "footprint", "plates", "start", "survivals"]);
});

test("its colours are readable in light and dark", () => {
  const css = read("palimpsest/palimpsest.css");
  const block = (selector) => { const at = css.indexOf(`${selector} {`); return Object.fromEntries([...css.slice(at, css.indexOf("}", at)).matchAll(/--pal-([\w-]+):\s*(#\w+)/g)].map((m) => [m[1], m[2]])); };
  const lum = (hex) => parseHex(hex).map((v) => v / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const [mode, c] of [["light", block(":root")], ["dark", block(':root[data-theme="dark"]')]]) {
    for (const [ink, paper] of [["ink", "paper"], ["ink", "sheet"], ["ink", "card"], ["ink", "floor"], ["ink", "ghost"], ["soft", "paper"], ["soft", "sheet"], ["soft", "card"], ["red", "paper"], ["red", "sheet"]]) {
      assert.ok(contrast(c[ink], c[paper]) >= 4.5, `${mode}: ${ink} on ${paper} is ${contrast(c[ink], c[paper]).toFixed(2)}`);
    }
    for (const [line, paper] of [["pencil", "floor"], ["pencil", "paper"], ["gold", "paper"], ["gold", "ghost"], ["gold", "floor"], ["red", "floor"]]) {
      assert.ok(contrast(c[line], c[paper]) >= 3, `${mode}: ${line} line on ${paper} is ${contrast(c[line], c[paper]).toFixed(2)}`);
    }
  }
});

// A quick version of npm run balance:palimpsest (docs/palimpsest/BALANCE.md).
test("skill matters and dead ends are rare", () => {
  const skilled = playMany(CONTENT, 100, "skilled", "lab");
  const careless = playMany(CONTENT, 100, "careless", "lab");
  assert.ok(skilled.won >= 0.6 && skilled.won <= 0.85, `skilled powers the Laboratory ${skilled.won}`);
  assert.ok(careless.won <= 0.1, `careless ${careless.won}`);
  assert.ok(playMany(CONTENT, 60, "skilled", "door").won >= 0.95, "the Standing Door is within reach");
  const stuck = (skilled.stuck + careless.stuck) / 2;
  assert.ok(stuck < 0.05, `stuck ${stuck}`);
});
