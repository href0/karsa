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
for (const [bad, why] of [["a: &x 1", "supported"], ["a: 1\na: 2", "twice"], ["a:\n\tb: 1", "tabs"], ["a: b: c", "colon"], ["a: [1", "expected"]]) assert.throws(() => Studio.yaml(bad), (e) => e.message.includes(why) && /line \d/.test(e.message), `YAML should refuse ${JSON.stringify(bad)}`);

// Specifications written before the studio existed can be read from their own folder.
for (const [name, least] of [["raka-pos", { req: 4, br: 4, scr: 5, op: 4, tc: 5 }], ["clinic-booking", { req: 6, br: 7, scr: 4, op: 5, tc: 10 }]]) {
  const count = {};
  for (const x of Object.values(Studio.read(readFiles(at("examples", name))).items)) count[x.kind] = (count[x.kind] || 0) + 1;
  for (const [kind, n] of Object.entries(least)) assert.ok(count[kind] >= n, `${name}: expected at least ${n} ${kind}, read ${count[kind] || 0}`);
}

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
  const prd = join(fresh, "spec/PRD.md");
  writeFileSync(prd, readFileSync(prd, "utf8") + "\nSee REQ-01.\n\n| ID | Question |\n|---|---|\n| OQ-02 | Does BR-99 apply? |\n");
  assert.match(build(fresh, { check: true }).open[0], /out of date/);
  assert.ok(build(fresh).open.includes("OQ-02 names BR-99, which no file defines"));
  assert.ok(!build(fresh, { check: true }).open.some((x) => /out of date/.test(x)));
} finally { rmSync(fresh, { recursive: true, force: true }); }
console.log(`Studio: ${code.length} files, ${shape(words.en).length} words in two languages and a new project verified`);
