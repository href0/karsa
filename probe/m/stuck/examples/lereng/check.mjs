// Verify the Lereng blueprint without a browser: node examples/lereng/check.mjs [--write]
import { readFileSync, writeFileSync } from "node:fs";
import vm from "node:vm";

const here = (path) => new URL(path, import.meta.url);
// The page loads the same files in the same order. Nothing touches the page before Studio.start().
const page = readFileSync(here("studio/index.html"), "utf8");
const scripts = [...page.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
const source = scripts.map((name) => readFileSync(here("studio/" + name), "utf8")).join("\n");
const app = vm.runInNewContext(source + "\n;({ FILES, RESULT, TRACE, REQS, RULES, TESTS, SCREENS, OPS, CMP, UNITS, TOKENS, BOARDS, FLOW, SCENES, seed, day, contrast, tokVal })", { URLSearchParams });

const problems = [];
const expect = (ok, text) => ok || problems.push(text);

for (const { id, pass } of app.RESULT) expect(pass, `${id} fails against the in-page mock`);

const known = new Set([...app.REQS, ...app.RULES, ...app.TESTS].map((x) => x.id).concat(Object.keys(app.SCREENS), Object.keys(app.OPS)));
const linked = new Set(app.TRACE.flat(2));
for (const id of linked) expect(known.has(id), `trace points to unknown ${id}`);
for (const id of known) expect(linked.has(id), `${id} is not linked in the trace table`);
for (const [id, c] of Object.entries(app.CMP)) for (const rule of c.rules) expect(known.has(rule), `${id} names unknown ${rule}`);

for (const unit of app.UNITS) {
  const rows = app.seed().bookings.filter((b) => b.units.includes(unit)).sort((a, b) => app.day(a.from) - app.day(b.from));
  rows.slice(1).forEach((b, i) => expect(app.day(b.from) > app.day(rows[i].to), `${unit} is promised twice: ${rows[i].code}, ${b.code}`));
}
for (const [name, { on }] of Object.entries(app.TOKENS.color))
  if (on) [0, 1].forEach((theme) => expect(app.contrast(app.tokVal(name, theme), app.tokVal(on, theme)) >= 4.5, `${name} on ${on} is below 4.5:1 in ${theme ? "dark" : "light"}`));

for (const [key, board] of Object.entries(app.BOARDS)) {
  const html = board.html();
  expect(!/undefined|NaN|\[object/.test(html), `board ${key} renders a missing value`);
}
for (const { from, to } of app.FLOW) for (const key of [from, to]) expect(app.BOARDS[key], `the flow points to unknown board ${key}`);
for (const [key, scene] of Object.entries(app.SCENES)) expect(scene.make().db.bookings.length >= 11, `scenario ${key} starts without data`);
for (const [name, make] of Object.entries(app.FILES)) {
  const target = here("spec/" + name), text = make();
  if (process.argv.includes("--write")) writeFileSync(target, text);
  let saved = "";
  try { saved = readFileSync(target, "utf8"); } catch { /* reported below */ }
  expect(saved === text, `spec/${name} is out of date, run with --write`);
}

if (problems.length) { console.error("Lereng check failed\n- " + problems.join("\n- ")); process.exit(1); }
console.log(`Lereng: ${app.RESULT.length} tests, ${linked.size} linked IDs, ${Object.keys(app.BOARDS).length} boards and ${Object.keys(app.FILES).length} spec files verified`);
