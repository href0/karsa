// Verify the example gallery without a browser: node scripts/check_gallery.mjs
// Every label is compared with the files of its example, so the page cannot promise a service, a test or a refusal that is not there.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadPage } from "../studio/build.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url)), EXAMPLES = join(ROOT, "examples"), text = (...p) => readFileSync(join(ROOT, ...p), "utf8");
const page = text("examples/index.html"), g = new Function(`${text("examples/gallery.js")};return { LEVELS, GALLERY, FILTERS, valuesOf, choices, search, waysOut, toHash, fromHash, cardOf };`)();
const same = (a, b, what) => assert.deepEqual([...a].sort(), [...b].sort(), what);

const folders = readdirSync(EXAMPLES, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
same(g.GALLERY.map((x) => x.folder), folders, "examples/gallery.js and the folders in examples/ differ");

// What a folder holds, read from its files. HTTP mock: scripts/mock.py serves the records of that folder, or the project brings its own spec/mock.py.
// A project keeps its service and its client in the folders that its own architecture names, such as api/ and web/client/.
const SPEC = { Requirements: "PRD.md", Rules: "DOMAIN.md", Architecture: "ARCHITECTURE.md", Design: "DESIGN.md", Contract: "openapi.yaml", Tests: "TESTS.md", "Trace table": "TRACEABILITY.md", Handoff: "HANDOFF.md" };
function holds(folder) {
  const at = (...p) => join(EXAMPLES, folder, ...p), spec = existsSync(at("spec")) ? at("spec") : at(), found = Object.keys(SPEC).filter((k) => existsSync(join(spec, SPEC[k])));
  const canvas = ["blueprint/index.html", "studio/index.html"].map((p) => at(p)).find((p) => existsSync(p) && /\/studio\/studio\.js"/.test(readFileSync(p, "utf8"))), project = canvas && loadPage(canvas).project();
  if (project) found.push("Canvas"); if (project?.prototype) found.push("Prototype");
  if (text("scripts/mock.py").includes(`"examples/${folder}/`) || existsSync(join(spec, "mock.py"))) found.push("HTTP mock");
  if (["service", "api/server.py"].some((p) => existsSync(at(p)))) found.push("Reference service"); if (["client/api.js", "web/client/api.js"].some((p) => existsSync(at(p)))) found.push("Typed client");
  return { found, spec, project };
}
const needs = { study: [], specification: ["Requirements", "Rules", "Design", "Contract", "Tests", "Trace table"], get blueprint() { return [...this.specification, "Canvas", "Prototype"]; }, get service() { return [...this.specification, "HTTP mock", "Reference service", "Typed client"]; } };
const levelOf = (found) => Object.keys(needs).filter((level) => needs[level].every((k) => found.includes(k))).at(-1);
assert.deepEqual(Object.keys(needs), Object.keys(g.LEVELS));
assert.deepEqual([[], ["Contract"], needs.specification, needs.blueprint, needs.service].map(levelOf), ["study", "study", "specification", "blueprint", "service"]);

const STUDIO = new Function(`${text("studio/text.js")};return STUDIO_TEXT`)(), readme = text("examples/README.md"), LANGUAGE = { en: "English", id: "Indonesian" };
for (const x of g.GALLERY) {
  const { found, spec, project } = holds(x.folder), own = (f) => readFileSync(join(spec, f), "utf8"), is = (ok, what) => assert.ok(ok, `${x.name}: ${what}`);
  same(x.files, found, `${x.name}: the gallery lists other files than the folder holds`);
  assert.equal(x.maturity, levelOf(found), `${x.name}: the level does not match its files`);
  is(x.maturity === "service" || /no service/i.test(g.LEVELS[x.maturity][1]), "its level does not say that there is no service");

  // The link opens a page of that folder, in the language that the card names.
  const entry = join(EXAMPLES, x.folder, x.entry); is(existsSync(entry), `${x.entry} is missing`); is(existsSync(join(EXAMPLES, x.folder, "README.md")), "README.md is missing");
  const start = readFileSync(entry, "utf8"); assert.equal(LANGUAGE[start.match(/<html lang="(\w+)"/)[1]], x.language, `${x.name}: the page is in another language`);
  if (project && x.maturity === "blueprint") { assert.equal(LANGUAGE[project.lang], x.language); is(x.reset.includes(STUDIO[project.lang].again), `the studio calls its reset “${STUDIO[project.lang].again}”`); }
  is(/reload/i.test(x.reset), "the card does not say how to start over");
  if (x.image) is(existsSync(join(EXAMPLES, x.folder, x.image[0])), "the picture is missing");

  // Roles are named in the rules or the design, and are exactly those of the role matrix where there is one. The refused request ends with a code of the contract.
  const roles = own("DOMAIN.md") + own("DESIGN.md"); for (const [name, there = name] of x.roles) is(new RegExp(`\\b${there}\\b`, "i").test(roles), `DOMAIN.md and DESIGN.md do not name the role ${there}`);
  const matrix = own("DOMAIN.md").match(/## Role matrix[^|]*\|([^\n]*)/)?.[1].split("|").map((c) => c.trim()).filter(Boolean).slice(2, -1);
  if (matrix) same(x.roles.map(([name, there = name]) => there), matrix, `${x.name}: the roles differ from the role matrix`);
  is(own("openapi.yaml").includes(x.refused.code), `the contract has no ${x.refused.code}`);
  is(x.simulated.length >= 3 && x.shows.length >= 3, "say at least three things that are simulated and three that it shows");

  const row = readme.split("\n").find((l) => l.startsWith(`| [${x.name}](${x.folder}/README.md) |`)); is(row, "examples/README.md has no row for it");
  assert.deepEqual(row.split("|").slice(2, 4).map((c) => c.trim()), [x.domain, g.LEVELS[x.maturity][0]], `${x.name}: examples/README.md gives another domain or level`);
  const card = g.cardOf(x); for (const [, link] of card.matchAll(/(?:href|src)="([^"]+)"/g)) is(existsSync(join(EXAMPLES, link.split("#")[0])), `${link} is missing`);
  if (project?.prototype) { const proto = project.prototype; is(proto.scenes[proto.first], "the prototype has no first scenario"); is(card.includes(`${x.entry}#prototype"`), "the card does not lead to the prototype"); }
  for (const s of x.simulated) is(card.includes(s), "the card hides what is simulated");
}
for (const [, [name, meaning]] of Object.entries(g.LEVELS)) assert.ok(readme.includes(`| ${name} | ${meaning} |`), `examples/README.md explains the level ${name} in other words`);

// Search and filter. Every value finds what carries it, conditions add up, and an empty result always offers a way out that works.
const names = (asked) => g.search(asked).map((x) => x.folder);
assert.equal(names({}).length, folders.length);
for (const f of Object.keys(g.FILTERS)) { assert.ok(page.includes(`<select id="${f}">`), `the page has no filter ${f}`); for (const v of g.choices(f)) same(names({ [f]: v }), g.GALLERY.filter((x) => g.valuesOf[f](x).includes(v)).map((x) => x.folder)); }
for (const x of g.GALLERY) for (const q of [x.name, x.domain, x.refused.code, ...x.shows, ...x.files, ...x.roles.map(([n]) => n)]) assert.ok(names({ q }).includes(x.folder), `“${q}” does not find ${x.name}`);
assert.deepEqual(names({ q: "  LOST   answer " }), names({ q: "answer lost" })); assert.deepEqual(names({ q: "service" }), ["kos-beres", "raka-pos"]); // a card that says “no service” is no match
assert.deepEqual([names({ q: "hotel" }), g.waysOut({ q: "hotel" })], [[], []]); assert.deepEqual(names({ q: "<b>" }), []);
let empty = 0;
for (const domain of ["", ...g.choices("domain")]) for (const role of ["", ...g.choices("role")]) for (const maturity of ["", ...g.choices("maturity")]) for (const q of ["", "lost answer", "hotel"]) {
  const asked = { q, domain, role, maturity }; assert.deepEqual(g.fromHash(`#${g.toHash(asked)}`), asked, "the address does not keep the search");
  if (names(asked).length) continue; empty++;
  for (const { drop, count } of g.waysOut(asked)) { assert.ok(count > 0); assert.equal(names({ ...asked, [drop]: "" }).length, count); }
}
assert.ok(empty > 100); assert.deepEqual(g.fromHash("#role=Pilot&domain=%3Cb%3E&x=1"), { q: "", domain: "", role: "", maturity: "" }); assert.deepEqual(g.fromHash("#rantang").q, "");
// Text and controls stay readable in both themes, and the dark colors are the same whether the system or the button asks for them.
const themes = [...page.matchAll(/color-scheme: (light|dark); ([^}]+)\}/g)].map(([, name, css]) => [name, Object.fromEntries([...css.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]))]);
assert.deepEqual(themes.map(([name]) => name), ["light", "dark", "dark"]); assert.deepEqual(themes[1], themes[2]);
const light = (hex) => { const [r, gr, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * gr + 0.0722 * b; };
const pairs = [["ink", "page", 4.5], ["ink", "card", 4.5], ["muted", "page", 4.5], ["muted", "card", 4.5], ["action", "card", 4.5], ["on-action", "action", 4.5], ["no", "no-bg", 4.5], ["edge", "page", 3], ["edge", "card", 3], ["focus", "page", 3], ["focus", "card", 3]];
for (const [name, color] of themes) for (const [a, b, least] of pairs) { const [low, high] = [light(color[a]), light(color[b])].sort((x, y) => x - y), ratio = (high + 0.05) / (low + 0.05); assert.ok(ratio >= least, `${a} on ${b} is ${ratio.toFixed(2)}:1 in the ${name} theme, below ${least}:1`); }
console.log(`Gallery: ${folders.length} examples match their files, ${Object.keys(g.FILTERS).length} filters and ${empty} empty results and ${pairs.length} color pairs in two themes verified`);
