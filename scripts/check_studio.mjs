// Verify the shared studio without a browser: node scripts/check_studio.mjs
// Projects check their own content in examples/<name>/check.mjs.
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build, loadPage, readFiles } from "../studio/build.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url)), at = (...p) => join(ROOT, ...p), text = (...p) => readFileSync(at(...p), "utf8");

// The folder is copied on its own, so its license and notices must travel with it and no link may leave it.
assert.equal(text("studio/LICENSE"), text("LICENSE"), "studio/LICENSE differs from LICENSE");
for (const f of ["icons-license.txt", "fonts/geist-license.txt"]) assert.ok(existsSync(at("studio", f)), `studio/${f} is missing`);
for (const [, link] of text("studio/README.md").matchAll(/\]\(([^)]+)\)/g)) assert.ok(!link.startsWith(".."), `studio/README.md links outside the folder: ${link}`);

// No product may leak into the shared code.
const code = readdirSync(at("studio")).filter((f) => /\.(js|mjs|css)$/.test(f));
for (const f of code) for (const name of readdirSync(at("examples"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name.split("-")[0])) assert.ok(!new RegExp(`\\b${name}\\b`, "i").test(text("studio", f)), `studio/${f} names the example ${name}`);

const Studio = loadPage(at("templates/blueprint/index.html"), Object.fromEntries([...["icons", "text", "studio", "spec"].map((f) => [`../studio/${f}.js`, text("studio", `${f}.js`)]), ["data.js", "Studio.load({});"]]));
const plain = (v) => JSON.parse(JSON.stringify(v));

// Both languages have the same words. text.js ends in constants, so read them through a copy of the page scope.
const words = new Function(`${text("studio/text.js")};return STUDIO_TEXT`)(), shape = (o) => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? shape(v).map((x) => `${k}.${x}`) : [`${k}:${typeof v}`])).sort();
assert.deepEqual(shape(words.id), shape(words.en), "studio/text.js misses a word in one language");

// Every icon that the engine asks for exists.
const icons = new Function(`${text("studio/icons.js")};return STUDIO_ICONS`)();
for (const [, name] of text("studio/studio.js").matchAll(/\bic\("([a-z0-9-]+)"\)/g)) assert.ok(icons[name], `icon ${name} is missing`);

// The YAML reader accepts what OpenAPI files use and refuses what it cannot read.
assert.deepEqual(plain(Studio.yaml('a: 1\nb: [x, "y, z", {c: null}]\nd:\n- e: \'it\'\'s\' # note\n  f: |\n    one\n    two\n- >-\n  folded\n  text\n"200": yes sir\n')), { a: 1, b: ["x", "y, z", { c: null }], d: [{ e: "it's", f: "one\ntwo\n" }, "folded text"], 200: "yes sir" });
for (const [bad, why] of [["a: &x 1", "supported"], ["a: 1\na: 2", "twice"], ["a:\n\tb: 1", "tabs"], ["a: b: c", "colon"], ["a: [1", "expected"], ["a: |2\n    b", "supported"], ["a: |+\n  b", "supported"]]) assert.throws(() => Studio.yaml(bad), (e) => e.message.includes(why) && /line \d/.test(e.message), `YAML should refuse ${JSON.stringify(bad)}`);

// Specifications written before the studio existed can be read from their own folder.
for (const [name, least] of [["raka-pos", { req: 4, br: 4, scr: 5, op: 4, tc: 5 }], ["clinic-booking", { req: 6, br: 7, scr: 4, op: 5, tc: 10 }]]) {
  const count = {};
  for (const x of Object.values(Studio.read(readFiles(at("examples", name))).items)) count[x.kind] = (count[x.kind] || 0) + 1;
  for (const [kind, n] of Object.entries(least)) assert.ok(count[kind] >= n, `${name}: expected at least ${n} ${kind}, read ${count[kind] || 0}`);
}

// The impact view follows docs/TRACEABILITY.md: ranges are spelled out and IDs left out on purpose are neither linked nor open.
const traced = Studio.read({ "PRD.md": "| ID | Text |\n|---|---|\n| REQ-01 | a |\n| BR-01 | b |\n| BR-02 | c |\n", "TESTS.md": "## TC-01 · x\n- A: b\n\n## TC-02 · y\n- A: b\n\n## TC-03 · z\n- A: b\n", "TRACEABILITY.md": "| Requirement | Rule | Test | Owner |\n|---|---|---|---|\n| REQ-01 | BR-01 | TC-01 to TC-03 | x |\n\n## Left out\n\n| ID | Reason |\n|---|---|\n| BR-02 | Covered by BR-01 |\n" });
assert.deepEqual(plain([traced.trace, traced.problems]), [[["REQ-01", "BR-01", "TC-01", "TC-02", "TC-03"]], []]);

// A new project made from the templates builds, goes stale after an edit and names a broken link.
const fresh = mkdtempSync(join(tmpdir(), "studio "));
try {
  cpSync(at("templates"), join(fresh, "spec"), { recursive: true });
  cpSync(at("templates/blueprint"), join(fresh, "blueprint"), { recursive: true });
  rmSync(join(fresh, "spec/blueprint"), { recursive: true });
  cpSync(at("studio"), join(fresh, "studio"), { recursive: true });
  const first = build(fresh), boards = Object.keys(first.Studio.project().boards);
  for (const key of ["scr-01", "cmp-01", "tokens", "op-gethealth"]) assert.ok(boards.includes(key), `a new project has no ${key} board`);
  assert.ok(first.open.every((x) => /is not linked in TRACEABILITY\.md$/.test(x)), `a new project starts with ${first.open.join(", ")}`);

  // The palette names the target of every pair, and measures every background that a color is used on.
  const pairs = first.Studio.palette(), row = (a, b) => pairs.match(new RegExp(`<tr><td>${a} with ${b}</td>.*?</tr>`))?.[0].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  assert.ok(pairs.includes("All 9 color pairs meet their own target."), "the palette sums up its pairs wrongly");
  assert.equal(row("border.control", "surface.page"), "border.control with surface.page 3 : 1 3.6 : 1 4.9 : 1 Pass");
  assert.ok(row("text.muted", "surface.sunken") && row("text.muted", "surface.page"), "the palette leaves out a background");
  const tokens = join(fresh, "spec/tokens.json"), right = readFileSync(tokens, "utf8");
  writeFileSync(tokens, right.replace('["border.control", ["surface.page"], 3]', '["border.control", ["surface.page"], 4.5]'));
  assert.ok(build(fresh).Studio.palette().includes("1 of 9 color pairs is below target."), "the palette hides a pair below its target");
  writeFileSync(tokens, right);

  // Mistakes of a first project are named with their file, and one mistake does not hide the rest of the canvas.
  const views = join(fresh, "blueprint/views.js"), art = readFileSync(views, "utf8"), breaks = (text) => { writeFileSync(views, text); try { return build(fresh).open.join("\n"); } catch (e) { return e.message; } finally { writeFileSync(views, art); } };
  assert.match(breaks(`${art}\nmissing();`), /^views\.js line \d+: missing is not defined/);
  assert.match(breaks(`${art}\nconst = 1;`), /^views\.js line \d+: /);
  assert.match(breaks(art.replace("html: () => `", "html: () => absent + `")), /board scr-01 cannot be drawn, views\.js line \d+: absent is not defined/);
  const flow = art.replace("  screens: {", '  flow: [{ from: "scr-01", on: "button", to: "scr-99", label: "x" }],\n  screens: {');
  assert.match(breaks(flow), /the flow points to unknown board scr-99/);
  writeFileSync(views, flow); build(fresh);
  assert.equal(build(fresh).Studio.project().flow.length, 0, "a line to an unknown board stays on the canvas"); writeFileSync(views, art);
  writeFileSync(join(fresh, "spec/openapi.yml"), "");
  assert.ok(build(fresh).open.includes("openapi.yml is not read, save it as openapi.yaml")); rmSync(join(fresh, "spec/openapi.yml"));

  const prd = join(fresh, "spec/PRD.md");
  writeFileSync(prd, readFileSync(prd, "utf8") + "\nSee REQ-01.\n\n| ID | Question |\n|---|---|\n| OQ-02 | Does BR-99 apply to `BR-01` and its constructor? |\n| OQ-3 | One digit |\n");
  assert.match(build(fresh, { check: true }).open[0], /out of date/);
  const next = build(fresh);
  assert.deepEqual(next.open.filter((x) => /OQ-/.test(x)), ["OQ-3 in PRD.md is not read, use two or three digits such as OQ-01", "OQ-02 names BR-99, which no file defines"]);
  assert.equal(next.Studio.project().items["OQ-02"].lead ?? next.Studio.project().items["OQ-02"].title, "Does BR-99 apply to BR-01 and its constructor?");
  assert.ok(Object.values(next.Studio.project().boards).some((b) => b.html().includes('to <span class="k-id" data-id="BR-01">BR-01</span> and')), "an ID in backticks is not linked");
  assert.ok(!build(fresh, { check: true }).open.some((x) => /out of date/.test(x)));
} finally { rmSync(fresh, { recursive: true, force: true }); }
console.log(`Studio: ${code.length} files, ${shape(words.en).length} words in two languages and a new project verified`);
