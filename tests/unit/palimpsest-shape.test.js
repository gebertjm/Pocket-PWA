// How The Palimpsest is put together: what may import what, its size, its
// colours, and a quick look at the balance.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ANNEXE, CONTENT } from "../../app/palimpsest/content/index.js";
import { facesOf, groundsOf } from "../../app/palimpsest/engine/grounds.js";
import { parseHex } from "../../app/themes.js";
import { playMany } from "../../scripts/palimpsest-bots.mjs";
import { faults, starter, usePaper } from "../../scripts/palimpsest-paper.mjs";
import { sketch } from "../../app/palimpsest/scenes/sketch.js";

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

test("the game stays within its 800 KB", () => {
  const size = files.reduce((n, f) => n + statSync(`${app}palimpsest/${f}`).size, 0);
  assert.ok(size < 800_000, `${size} bytes`);
});

test("plates are sound: joined-up cells, openings on outside walls, one number each", () => {
  for (const [content, rooms, copies] of [[CONTENT, 11, 15], [ANNEXE, 12, 17]]) {
    const all = Object.entries(content.plates);
    assert.equal(all.filter(([, p]) => !p.lost).length, rooms);
    assert.equal(all.reduce((n, [, p]) => n + p.copies, 0), copies);
    assert.equal(new Set(all.map(([, p]) => p.number)).size, all.length);
    for (const [id, p] of all) if (p.lost) assert.equal(p.copies, 0, id);
    const step = { N: [0, 1], E: [1, 0], S: [0, -1], W: [-1, 0] };
    for (const [id, p] of all) {
      assert.ok(p.doors.length || p.lost, id);
      if (p.department) assert.ok(content.departments[p.department], id);
      const cells = new Set(p.cells.map(String));
      const openings = [...p.doors, ...p.windows];
      assert.equal(new Set(openings.map(String)).size, openings.length, `${id}: one opening to a wall`);
      for (const [cell, side] of openings) {
        const [x, y] = p.cells[cell];
        assert.ok(!cells.has(String([x + step[side][0], y + step[side][1]])), `${id}: ${cell}${side} is an outside wall`);
      }
    }
  }
});

test("rooms and documents fit together", async () => {
  usePaper();
  const css = read("palimpsest/palimpsest.css");
  const opened = new Set(Object.values(CONTENT.epilogue.slips));
  const sheets = groundsOf(CONTENT).flatMap((g) => [...facesOf(g), g.middle, ...Object.values(g.over || {})].filter(Boolean));
  assert.equal(sheets.length, 11);
  for (const content of sheets) for (const [plate, scene] of Object.entries(content.scenes)) {
    assert.ok(content.plates[plate], plate);
    const file = content.plates[plate].drawn || plate;
    assert.ok(files.includes(`scenes/${file}.js`), `${plate} has a drawing`);
    const drawing = read(`palimpsest/scenes/${file}.js`);
    assert.ok(drawing.length < 20_000, `${plate}: ${drawing.length} bytes`);
    // Drawn in several states: every part, door and window is there, once, and
    // every line is where it should be.
    assert.deepEqual(faults(content, plate, (await import(`../../app/palimpsest/scenes/${file}.js`))[plate], css), [], plate);
    for (const [key, part] of Object.entries(scene.parts)) {
      assert.ok(part.name && [part.document, part.say, part.board].filter(Boolean).length === 1, `${plate}: ${key} has words, a document or a board`);
      for (const p of [part, ...(part.cases || [])]) for (const id of [p.document, p.reads].filter(Boolean)) opened.add(id);
    }
  }
  // What is added to a thing once the game has ended: it has words, on a thing
  // that has words already, so that neither takes the other's place.
  for (const face of sheets) for (const [plate, things] of Object.entries(face.also || {})) for (const [key, also] of Object.entries(things)) {
    const part = face.scenes[plate].parts[key];
    // Where the thing is a paper itself, both are offered, so the new one has a name.
    assert.ok(also.say && (part.document ? also.turn : part.say) && !part.reads && !part.cases?.some((c) => c.reads || c.document), `${face.sheet}, ${plate}: ${key} can have words added`);
    if (also.reads) opened.add(also.reads);
  }
  // What a hollow in a wall holds, in any room of the newer of two sheets.
  for (const face of groundsOf(CONTENT).flatMap(facesOf).filter((f) => f.hollow)) assert.ok(face.hollow.name && face.hollow.say);
  const pictures = read("palimpsest/scenes/pictures.js");
  for (const p of groundsOf(CONTENT).flatMap((g) => Object.values(g.puzzles))) for (const id of p.order || p.place || p.form ? p.give || [] : p.steps.flatMap((s) => s.give || [])) opened.add(id);
  for (const [id, doc] of Object.entries(CONTENT.documents)) {
    assert.ok(opened.has(id), `${id} can be found`);
    assert.ok(doc.lines.join(" ").split(/\s+/).length <= 120, `${id} is short`);
    if (doc.picture) assert.ok(pictures.includes(`function ${doc.picture}(`), `${id}: ${doc.picture} is drawn`);
  }
});

test("the check on drawings sees what is wrong with one", () => {
  usePaper();
  const css = read("palimpsest/palimpsest.css");
  const wrong = (change) => faults(CONTENT, "lodge", (state) => { const s = sketch({}); return change([s.shell(), ...s.doors(state, { "door-0": ["right", 1.2], "door-1": ["back", 2.5] }), ...Object.keys(CONTENT.scenes.lodge.parts).map((key) => s.part(key, s.box(0, 1, 0, 1, 1, 2)))], s, state); }, css).join("; ");
  assert.equal(wrong((all) => all), "");
  assert.match(wrong((all) => all.slice(0, -1)), /lamp is never drawn/);
  assert.match(wrong((all, s) => [...all, s.part("lamp")]), /lamp is drawn twice/);
  assert.match(wrong((all, s) => [...all, s.part("kettle")]), /kettle isn't in content/);
  assert.match(wrong(([shell, , ...all]) => [shell, ...all]), /door-\d, to the [NE], isn't drawn/);
  assert.match(wrong((all, s) => [...all, s.fill([[0, 0, NaN]], "wood")]), /path has d="MNaN/);
  assert.match(wrong((all, s) => [...all, s.fill([[0, 0, 1]], "wodo")]), /no style is called pal-s-wodo/);
  assert.match(wrong((all, s, { powered }) => (powered ? [...all, s.pendant(0, 1, 1, true), s.pendant(1, 1, 1, true)] : all)), /two things have the id pal-glow/);
});

test("any plate can be given a first drawing, with nothing wrong with it", async () => {
  usePaper();
  const css = read("palimpsest/palimpsest.css");
  const parts = Object.fromEntries(["radiator", "lamp", "desk", "clock", "stove", "safe", "map"].map((key) => [key, { name: key, say: "" }]));
  for (const plate of Object.keys(CONTENT.plates)) for (const things of [parts, { desk: parts.desk }, {}]) {
    const content = { ...CONTENT, scenes: { ...CONTENT.scenes, [plate]: { about: "", parts: things } } };
    const code = starter(content, plate).replace("./sketch.js", new URL("../../app/palimpsest/scenes/sketch.js", import.meta.url).href);
    const made = await import(`data:text/javascript,${encodeURIComponent(code)}`);
    assert.deepEqual(faults(content, plate, made[plate], css), [], `${plate}\n${code}`);
  }
});

test("the journal can't know anything the player doesn't", () => {
  const imports = (file) => [...read(`palimpsest/${file}`).matchAll(/(?:from|import\() ?"([^"]+)"/g)].map((m) => m[1].split("/").at(-1)).sort();
  assert.deepEqual(imports("journal.js"), []);
  assert.deepEqual(imports("ui/journal.js"), ["document.js", "dom.js", "journal.js", "plan.js", "trestle.js", "trestle.js"]);
  assert.deepEqual(imports("ui/document.js"), ["dom.js", "pictures.js"]);
  assert.deepEqual(imports("trestle.js"), ["grid.js", "grounds.js"]);
  assert.deepEqual(imports("ui/trestle.js"), ["dom.js", "grid.js", "plan.js", "trestle.js", "words.js"]);
  for (const file of ["trestle.js", "ui/trestle.js", "ui/journal.js", "ui/document.js", "ui/plan.js", "journal.js"]) assert.doesNotMatch(read(`palimpsest/${file}`), /truth/i, file);
  // It is handed the papers and, of each ground, a few parts of it by name.
  // (What Passages carry there is one: "How it works" says it, and a plan draws it.)
  const main = read("palimpsest/main.js");
  assert.match(main, /openJournal\(\{ documents, grounds: .+\.map\(seen\) \}/);
  const [, taken, given] = main.match(/const seen = \(\{ ([^}]+) \}\) => \(\{ ([^}]+) \}\);/);
  assert.equal(taken, given);
  assert.deepEqual(given.split(", ").sort(), ["after", "blank", "carries", "footprint", "id", "name", "place", "plates", "sheet", "start", "survivals"]);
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
