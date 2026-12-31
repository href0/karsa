// Test the trace rules with an invented specification, and break copies of the examples: node tools/trace/test.mjs
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { dataFile } from "../../studio/build.mjs";
import { find } from "../contract/read.mjs";
import { PROMPT } from "./spec.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url)), TOOL = fileURLToPath(new URL("trace.mjs", import.meta.url));
const run = (...args) => new Promise((done) => execFile(process.execPath, [TOOL, ...args], (error, out, err) => done({ status: error ? error.code : 0, text: out + err, out })));
const within = async (use) => { const dir = mkdtempSync(join(tmpdir(), "karsa-trace-")); try { return await use(dir); } finally { rmSync(dir, { recursive: true }); } };
// Every case has its own directory, so as many run at once as there are processors, up to four.
const all = async (items, use) => { const queue = [...items]; await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, async () => { while (queue.length) await use(queue.shift()); })); };
const write = (dir, files) => { for (const [name, text] of Object.entries(files)) { mkdirSync(dirname(join(dir, name)), { recursive: true }); writeFileSync(join(dir, name), text); } };

const operation = (id, schema) => `
    post:
      operationId: ${id}
      requestBody: {content: {application/json: {schema: {$ref: '#/components/schemas/${schema}'}}}}
      responses: {'200': {description: Stored}}`;
const spec = () => ({
  "PRD.md": `# Library
| ID | Story | Rule |
|---|---|---|
| REQ-01 | Borrow a book | BR-01 |
| REQ-02 | Return a book | BR-02 |

## Rules
- BR-01 · At most three books.
- **BR-02** · A return ends the loan. BR-01 counts again.

| ID | Question | Affects |
|---|---|---|
| OQ-01 | May a loan be longer? | BR-01 |
`,
  "DESIGN.md": `| Screen | Action | Component | Operation |
|---|---|---|---|
| SCR-01 Desk | Borrow | CMP-01 | borrowBook |
| SCR-02 Shelf | Return | CMP-01 | returnBook |

| ID | Component |
|---|---|
| CMP-01 | Button |
`,
  "TESTS.md": `| ID | Requirement | Scenario |
|---|---|---|
| TC-01 | REQ-01 | Third book |
| TC-02 | REQ-01 | Fourth book |
| TC-03 | REQ-02 | Return |

## TC-02 · REQ-01
- Seed: three loans
`,
  "openapi.yaml": `openapi: 3.0.3
info: {title: Library, version: 0.1.0}
paths:
  /loans:${operation("borrowBook", "Loan")}
  /returns:${operation("returnBook", "Return")}
components:
  schemas:
    Loan: {type: object, properties: {book: {$ref: '#/components/schemas/Book'}}}
    Book: {type: string}
    Return: {type: object}
`,
  "contract-cases.json": JSON.stringify({ valid: [{ name: "One loan", schema: "Loan", file: "data.json", at: "/loan" }, { name: "A title", schema: "Book", value: "Atlas" }], invalid: [{ name: "Text as return", schema: "Return", error: " type", value: "x" }] }),
  "data.json": JSON.stringify({ loan: { book: "Atlas" } }),
  "seed.js": "// BR-01\nconst seed = 'three-loans';\n",
  "TRACEABILITY.md": `| Requirement | Rule | Screen | Operation | Fixture | Test |
|---|---|---|---|---|---|
| REQ-01 | BR-01 | SCR-01 | borrowBook | data.json#/loan, seed.js#three-loans | TC-01, TC-02 |
| REQ-02 | BR-02 | SCR-02 | returnBook | – | TC-03 |
`,
});
const change = (file, from, to) => (files) => { assert(files[file].includes(from), `${file} has no ${from}`); files[file] = files[file].replace(from, to); };
const drop = (...names) => (files) => { for (const name of names) delete files[name]; };
const both = (...edits) => (files) => edits.forEach((edit) => edit(files));
const REASONS = "\n| ID | Reason |\n|---|---|\n";
const omit = (file) => change("PRD.md", "## Rules", `| Section | Reason |\n|---|---|\n| ${file} | Nothing to hold |\n\n## Rules`);
const OPERATIONS = (second) => `| Operation | Does | Input | Success | Errors | Rules |\n|---|---|---|---|---|---|\n| \`borrowBook\` | Lends a book | book | the loan | LIMIT | BR-01 |\n| ${second} | Ends a loan | loan | – | – | BR-02 |\n`;
const listed = (second = "returnBook") => (files) => { drop("openapi.yaml", "contract-cases.json")(files); files["OPERATIONS.md"] = OPERATIONS(second); change("TRACEABILITY.md", "data.json#/loan, ", "")(files); };
const small = (files) => { for (const name of Object.keys(files)) delete files[name]; files["PRD.md"] = "| ID | Story | Rule |\n|---|---|---|\n| REQ-01 | Sort the list | BR-01 |\n\n| ID | Rule |\n|---|---|\n| BR-01 | Newest first |\n"; files["TRACEABILITY.md"] = "| Requirement | Rule |\n|---|---|\n| REQ-01 | BR-01 |\n"; };

// [what changes, edit, exit code, expected text]. Every line of a failure must be expected, so nothing extra is reported.
const cases = [
  ["nothing", () => {}, 0, [/2 requirements, 2 rules, 2 screens, 2 operations, 3 tests linked in 2 rows/]],
  ["test deleted", both(change("TESTS.md", "| TC-03 | REQ-02 | Return |\n", "")), 1, [/missing · TC-03 · is not defined in TESTS.md.*Restore it there[^]*TRACEABILITY.md:4/]],
  ["operation renamed", change("openapi.yaml", "returnBook", "endLoan"), 1, [/missing · returnBook · is not defined in openapi.yaml\. Was it renamed to endLoan\?[^]*TRACEABILITY.md:4[^]*DESIGN.md:4/, /orphan · endLoan[^]*openapi.yaml:/]],
  ["rule removed", change("PRD.md", "- BR-01 · At most three books.\n", ""), 1, [/missing · BR-01[^]*TRACEABILITY.md:3[^]*PRD.md:4/]],
  ["number written differently", change("TRACEABILITY.md", "BR-02", "BR-2"), 1, [/missing · BR-2 .*renamed to BR-02\?/, /orphan · BR-02/]],
  ["unknown ID in a text", (f) => { f["DESIGN.md"] += "\nSee SCR-09.\n"; }, 1, [/missing · SCR-09 · is not defined in DESIGN.md[^]*DESIGN.md:10/]],
  ["ID in a code block, a comment and a link to another project", (f) => { f["README.md"] = "```\nBR-77\n```\n<!-- BR-78 -->\nSee [BR-79](../other/PRD.md) and [BR-80](https://other.example/BR-81).\n"; }, 0, [/linked in 2 rows/]],
  ["requirement twice", change("PRD.md", "| REQ-02 | Return a book | BR-02 |", "| REQ-02 | Return a book | BR-02 |\n| REQ-02 | Lose a book | BR-02 |"), 1, [/duplicate · REQ-02 · is defined twice[^]*PRD.md:5\n[^]*PRD.md:6/]],
  ["requirement twice in two tables", change("PRD.md", "## Rules", "| ID | Story | Rule |\n|---|---|---|\n| REQ-01 | Reserve | BR-01 |\n\n## Rules"), 1, [/duplicate · REQ-01/]],
  ["a second table with details", change("PRD.md", "## Rules", "| ID | Value |\n|---|---|\n| REQ-01 | High |\n\n## Rules"), 0, [/2 requirements/]],
  ["row deleted, details kept", (f) => { f["PRD.md"] = f["PRD.md"].replace("| REQ-02 | Return a book | BR-02 |\n", "") + "\n| ID | Value |\n|---|---|\n| REQ-01 | High |\n| REQ-02 | Low |\n"; }, 1, [/missing · REQ-02 · is not defined in PRD.md[^]*TRACEABILITY.md:4[^]*PRD.md:/]],
  ["row deleted, details kept in two tables", (f) => { f["PRD.md"] = f["PRD.md"].replace("| REQ-02 | Return a book | BR-02 |\n", "") + "\n| ID | Value |\n|---|---|\n| REQ-01 | High |\n| REQ-02 | Low |\n\n| ID | Before | After |\n|---|---|---|\n| REQ-02 | Slow | Fast |\n\n## REQ-02 · Return\n"; }, 1, [/missing · REQ-02 · is not defined in PRD.md[^]*TRACEABILITY.md:4/]],
  ["rule repeated in details of another file", (f) => { f["PRD.md"] = f["PRD.md"].replace("- **BR-02** · A return ends the loan. BR-01 counts again.\n", ""); f["DOMAIN.md"] = "| ID | Rule |\n|---|---|\n| BR-02 | A return ends the loan |\n\n| ID | Limit |\n|---|---|\n| BR-02 | None |\n| BR-01 | Four books |\n"; }, 1, [/duplicate · BR-01 · is defined in two files[^]*PRD.md:8[^]*DOMAIN.md:8/]],
  ["component in details of the first file, defined in the second", (f) => { f["DESIGN.md"] += "\n| ID | Width |\n|---|---|\n| CMP-01 | 40 |\n| CMP-02 | 80 |\n"; f["COMPONENTS.md"] = "| ID | Component |\n|---|---|\n| CMP-02 | Field |\n"; }, 1, [/duplicate · CMP-02 · is defined in two files[^]*COMPONENTS.md:3[^]*DESIGN.md:13/]],
  ["a number used again in a table of new requirements", (f) => { f["PRD.md"] += "\n| ID | Quality |\n|---|---|\n| REQ-02 | Fast |\n| REQ-03 | Safe |\n| REQ-04 | Clear |\n"; f["TRACEABILITY.md"] += "| REQ-03 | BR-01 | – | – | – | – |\n| REQ-04 | BR-01 | – | – | – | – |\n"; }, 1, [/duplicate · REQ-02/]],
  ["rule in two files", (f) => { f["DOMAIN.md"] = "- BR-01 · At most four books.\n"; }, 1, [/duplicate · BR-01 · is defined in two files[^]*PRD.md:8[^]*DOMAIN.md:1/]],
  ["rules in DOMAIN.md only", (f) => { const at = f["PRD.md"].indexOf("## Rules"), end = f["PRD.md"].indexOf("| ID | Question"); f["DOMAIN.md"] = f["PRD.md"].slice(at, end); f["PRD.md"] = f["PRD.md"].slice(0, at) + f["PRD.md"].slice(end); }, 0, [/2 rules/]],
  ["test block twice", (f) => { f["TESTS.md"] += "\n## TC-02 · REQ-01\n- Again\n"; }, 1, [/duplicate · TC-02/]],
  ["operation twice", change("openapi.yaml", "returnBook", "borrowBook"), 1, [/duplicate · borrowBook[^]*openapi.yaml:6[^]*openapi.yaml:11/, /missing · returnBook/]],
  ["screen without a row", change("DESIGN.md", "| SCR-02 Shelf", "| SCR-03 Report | Read | CMP-01 | – |\n| SCR-02 Shelf"), 1, [/orphan · SCR-03 · is in no row of TRACEABILITY.md[^]*DESIGN.md:4/]],
  ["screen left out with a reason", both(change("DESIGN.md", "| SCR-02 Shelf", "| SCR-03 Report | Read | CMP-01 | – |\n| SCR-02 Shelf"), (f) => { f["TRACEABILITY.md"] += REASONS + "| SCR-03 | Reads a paper list |\n"; }), 0, [/3 screens.*1 left out with a reason/]],
  ["left out without a reason", both(change("DESIGN.md", "| SCR-02 Shelf", "| SCR-03 Report | Read | CMP-01 | – |\n| SCR-02 Shelf"), (f) => { f["TRACEABILITY.md"] += REASONS + "| SCR-03 | – |\n"; }), 1, [/unreadable · SCR-03 · gives no reason/]],
  ["left out and linked", (f) => { f["TRACEABILITY.md"] += REASONS + "| SCR-02 | Paper |\n"; }, 1, [/mismatch · SCR-02 · is listed as left out, but a row links it/]],
  ["requirement linked to nothing", change("TRACEABILITY.md", "| REQ-02 | BR-02 | SCR-02 | returnBook | – | TC-03 |", "| REQ-02 | – | – | – | – | – |"), 1, [/orphan · REQ-02/, /orphan · BR-02/, /orphan · SCR-02/, /orphan · returnBook/, /orphan · TC-03/]],
  ["home file links another requirement", change("TESTS.md", "| TC-03 | REQ-02", "| TC-03 | REQ-01"), 1, [/mismatch · TC-03, REQ-01[^]*TESTS.md:5[^]*TRACEABILITY.md:4/]],
  ["home file links another operation", change("DESIGN.md", "| CMP-01 | returnBook |", "| CMP-01 | returnBook, borrowBook |"), 1, [/mismatch · SCR-02, borrowBook/]],
  ["two requirements in a row", change("TRACEABILITY.md", "| REQ-02 |", "| REQ-02, REQ-01 |"), 1, [/names 2 requirements/]],
  ["words in an ID column", change("TRACEABILITY.md", "| TC-03 |", "| TC-03 later |"), 1, [/unreadable · "later" does not belong in the column Test/]],
  ["wrong kind in a column", change("TRACEABILITY.md", "TC-01, TC-02", "TC-01, TC-02, BR-01"), 1, [/unreadable · BR-01 · "BR-01" does not belong in the column Test/]],
  ["starter prompt left as a fixture", change("TRACEABILITY.md", "| – | TC-03 |", "| <file#/pointer> | TC-03 |"), 3, [/is not filled in yet, 1 open point\n- unfilled · .* is still a starter prompt/]],
  ["starter prompt left", change("TRACEABILITY.md", "| returnBook |", "| <operationId> |"), 3, [/still a starter prompt/, /unfilled · returnBook · is in no row/]],
  ["new requirement while the table is unfinished", both(change("TRACEABILITY.md", "| returnBook |", "| <operationId> |"), change("PRD.md", "| REQ-02 | Return", "| REQ-03 | Renew a book | – |\n| REQ-02 | Return")), 3, [/still a starter prompt/, /unfilled · returnBook/, /unfilled · REQ-03/]],
  ["starter prompt next to a real problem", both(change("TRACEABILITY.md", "| returnBook |", "| <operationId> |"), change("TRACEABILITY.md", "TC-01, TC-02", "TC-01, TC-02, TC-09")), 1, [/failed, 3 problems/, /missing · TC-09/, /unfilled · returnBook/]],
  ["entry that is a starter prompt itself", change("DESIGN.md", "| SCR-02 Shelf", "| SCR-03 <screen name> | <action> | CMP-01 | – |\n| SCR-02 Shelf"), 3, [/unfilled · SCR-03/]],
  ["written entry that no row links", change("DESIGN.md", "| SCR-02 Shelf", "| SCR-03 Report | <b>Read</b> at `/reports/<name>` | CMP-01 | – |\n| SCR-02 Shelf"), 1, [/orphan · SCR-03/]],
  ...["Stock < 5 or > 10", "Stock <5 or >10", "x <5, y>3", "a<b, c>d", "List<Item>", "<https://example.org/a>", "<me@example.org>", '<span class="x">Stock</span>', "<u>Stock</u>", "Press <kbd>Enter</kbd>"].map((text) => [`written entry with ${text}`, change("DESIGN.md", "| SCR-02 Shelf", `| SCR-03 Report | ${text} | CMP-01 | – |\n| SCR-02 Shelf`), 1, [/orphan · SCR-03/]]),
  ["comparison in an ID column", change("TRACEABILITY.md", "| TC-03 |", "| < 5 and > 3 |"), 1, [/unreadable · "< 5 > 3" does not belong/, /orphan · TC-03/]],
  ["operation of the sample contract", (f) => { f["openapi.yaml"] = f["openapi.yaml"].replace("title: Library", "title: <Product> API"); change("TRACEABILITY.md", "| returnBook |", "| – |")(f); }, 3, [/unfilled · returnBook/]],
  ["left out with a starter prompt as reason", both(change("DESIGN.md", "| SCR-02 Shelf", "| SCR-03 Report | Read | CMP-01 | – |\n| SCR-02 Shelf"), (f) => { f["TRACEABILITY.md"] += REASONS + "| SCR-03 | <why> |\n"; }), 3, [/unfilled · SCR-03 · gives no reason/]],
  ["a range of tests", change("TRACEABILITY.md", "TC-01, TC-02", "TC-01 to TC-02"), 0, [/3 tests/]],
  ["columns recognized without their names", change("TRACEABILITY.md", "| Requirement | Rule | Screen | Operation | Fixture | Test |", "| Kebutuhan | Aturan | Layar | Perintah | Fixture | Tes |"), 0, [/2 operations/]],
  ["fixture file missing", change("TRACEABILITY.md", "data.json#", "old.json#"), 1, [/missing · old.json#\/loan · old.json is not a file/]],
  ["fixture outside the specification", change("TRACEABILITY.md", "data.json#/loan", "../data.json"), 1, [/missing · \.\.\/data.json/]],
  ["fixture pointer wrong", change("TRACEABILITY.md", "#/loan", "#/loans"), 1, [/missing · data.json#\/loans · data.json cannot be followed: nothing at \/loans/]],
  ["fixture text wrong", change("TRACEABILITY.md", "#three-loans", "#four-loans"), 1, [/has no "four-loans"/]],
  ["contract unreadable", change("openapi.yaml", "openapi: 3.0.3", "openapi: 3.1.0"), 1, [/unreadable · only OpenAPI 3.0 is supported/]],
  ["trace table gone", drop("TRACEABILITY.md"), 1, [/missing · does not exist, although this directory has requirements/]],
  ["requirements gone", drop("PRD.md"), 1, [/missing · REQ-01, REQ-02 · does not exist/, /missing · BR-01, BR-02 · does not exist/]],
  ["tests gone", drop("TESTS.md"), 1, [/missing · TC-01, TC-02, TC-03 · does not exist.*Omitted sections/]],
  ["tests left out as recorded", both(drop("TESTS.md"), omit("TESTS.md")), 0, [/TESTS.md is left out on purpose, so 3 test IDs/]],
  ["contract left out as recorded", both(drop("openapi.yaml", "contract-cases.json"), omit("openapi.yaml")), 0, [/openapi.yaml is left out on purpose, so 2 operation IDs/]],
  ["operations listed without HTTP", listed(), 0, [/2 requirements, 2 rules, 2 screens, 2 operations, 3 tests linked in 2 rows/]],
  ["listed operation renamed", listed("endLoan"), 1, [/missing · returnBook · is not defined in OPERATIONS.md\. Was it renamed to endLoan\?[^]*TRACEABILITY.md:4[^]*DESIGN.md:4/, /orphan · endLoan[^]*OPERATIONS.md:4/]],
  ["listed operation that is no name", listed("return a book"), 1, [/unreadable · "return a book" is no operation name/, /missing · returnBook · is not defined in OPERATIONS.md/]],
  ["operations listed and in a contract", (f) => { f["OPERATIONS.md"] = OPERATIONS("returnBook"); }, 1, [/duplicate · both define operations[^]*openapi.yaml[^]*OPERATIONS.md/]],
  ["operations gone, no contract either", drop("openapi.yaml", "contract-cases.json"), 1, [/missing · borrowBook, returnBook · does not exist, and neither does OPERATIONS.md/]],
  ["requirement and rule in separate rows", change("TRACEABILITY.md", "| REQ-02 | BR-02 |", "| REQ-02 | – | – | – | – | TC-03 |\n| REQ-02 | BR-02 |"), 0, [/linked in 3 rows/]],
  ["rule that no row links to a test", change("TRACEABILITY.md", "| REQ-02 | BR-02 | SCR-02 | returnBook | – | TC-03 |", "| REQ-02 | BR-02 | SCR-02 | returnBook | – | – |\n| REQ-02 | – | – | – | – | TC-03 |"), 0, [/note · no test for BR-02\n/, /linked in 3 rows/]],
  ["a small feature with two files", small, 0, [/1 requirement, 1 rule, 0 screens, 0 operations, 0 tests linked in 1 row/, /no test for REQ-01/]],
  ["a small feature without rules in the table", both(small, (f) => { f["TRACEABILITY.md"] = "| Requirement | Test |\n|---|---|\n| REQ-01 | TC-01 |\n"; }), 1, [/orphan · BR-01/, /missing · TC-01/]],
];
await all(cases, ([name, edit, status, expected]) => within(async (dir) => {
  const files = spec();
  edit(files);
  write(dir, files);
  const before = JSON.stringify(readdirSync(dir).map((f) => readFileSync(join(dir, f), "utf8")));
  const { status: found, text } = await run("check", dir);
  assert.equal(found, status, `${name}: exit ${found}\n${text}`);
  for (const pattern of expected) assert.match(text, pattern, name);
  if (status) assert.equal((text.match(/^- /gm) || []).length, expected.length, `${name}: more or fewer problems than expected\n${text}`);
  assert.equal(JSON.stringify(readdirSync(dir).map((f) => readFileSync(join(dir, f), "utf8"))), before, `${name}: the check changed a file`);
}));

// A project on the studio keeps its mock in blueprint/, beside spec/. Its records count as a fixture. The generated copy, other folders and a specification with another name do not.
await within(async (dir) => {
  const name = (path) => { const files = spec(); change("TRACEABILITY.md", "data.json#/loan", path)(files); return files; };
  for (const [folder, path, status] of [["spec", "../blueprint/mock.js#three", 0], ["spec", "../blueprint/mock.js#four", 1], ["spec", "../blueprint/data.js", 1], ["spec", "../blueprint/../other/mock.js", 1], ["docs", "../blueprint/mock.js", 1]]) {
    write(join(dir, folder), name(path)); write(dir, { "blueprint/mock.js": "three loans", "blueprint/data.js": "three", "other/mock.js": "three" });
    assert.equal((await run("check", join(dir, folder))).status, status, `${path} from ${folder}/`);
  }
});

// Impact of one ID, output for scripts and exit codes.
await within(async (dir) => {
  write(dir, { ...spec(), "blueprint/data.js": dataFile(spec()) }); // the canvas page holds a copy of every file and is not listed
  const { status, out } = await run("impact", "BR-01", dir, "--json"), found = JSON.parse(out), ids = (name) => found.affected[name].map((x) => x.id);
  assert.equal(status, 0);
  assert.deepEqual([ids("requirements"), ids("rules"), ids("screens"), ids("operations"), ids("tests")], [["REQ-01"], [], ["SCR-01"], ["borrowBook"], ["TC-01", "TC-02"]]);
  assert.deepEqual(found.fixtures, ["data.json#/loan", "seed.js#three-loans"]);
  assert.deepEqual(found.contractData.map((c) => c.name), ["One loan", "A title"]);
  assert.deepEqual(found.mentions.map((m) => m.split("/").at(-1)), ["PRD.md:4", "PRD.md:9", "PRD.md:13", "seed.js:1"]);
  const text = await run("impact", "BR-01", dir);
  for (const part of [/Operations\n {2}borrowBook · POST \/loans/, /Screens\n {2}SCR-01 · Desk/, /Fixtures\n.*data.json#\/loan/, /Tests\n {2}TC-01 · /]) assert.match(text.text, part);
  assert.deepEqual(JSON.parse((await run("impact", "returnBook", dir, "--json")).out).affected.rules.map((x) => x.id), ["BR-02"]);
  assert.equal((await run("impact", "BR-09", dir)).status, 1);
  // An open decision is in no row, so its own entry leads on. A linked rule needs no such lead.
  assert.deepEqual([JSON.parse((await run("impact", "OQ-01", dir, "--json")).out).named.map((x) => x.id), found.named], [["BR-01"], []]);
  assert.match((await run("impact", "OQ-01", dir)).text, /run impact for each of these\n {2}BR-01/);

  const good = JSON.parse((await run("check", dir, "--json")).out);
  assert.equal(good.ok, true);
  assert.equal(good.specs[0].count.tests, 3);
  const files = spec();
  change("TESTS.md", "| TC-03 | REQ-02 | Return |\n", "")(files);
  write(dir, files);
  const bad = await run("check", dir, "--json"), report = JSON.parse(bad.out);
  assert.deepEqual([bad.status, report.ok, report.specs[0].problems.map((p) => [p.kind, p.ids])], [1, false, [["missing", ["TC-03"]]]]);
  const partial = await run("impact", "BR-01", dir);
  assert.equal(partial.status, 1);
  assert.match(partial.text, /this list may be incomplete/);
  const empty = join(dir, "empty");
  mkdirSync(empty);
  for (const args of [[], ["check"], ["check", join(dir, "nowhere")], ["check", dir, "--fix"], ["impact", "BR-01"], ["impact", "BR-01", empty], ["impact", "BR-01", join(ROOT, "examples")], ["check", empty], ["check", join(dir, "PRD.md")]]) assert.equal((await run(...args)).status, 2, args.join(" "));
  assert.equal(JSON.parse((await run("check", join(dir, "nowhere"), "--json")).out).ok, false);
});

// Every prompt of the starter pack is recognized where it stands.
{
  const all = new RegExp(PROMPT.source, "gi");
  let count = 0;
  for (const file of readdirSync(join(ROOT, "templates")).filter((f) => /\.(md|yaml)$/.test(f))) {
    const text = readFileSync(join(ROOT, "templates", file), "utf8");
    const written = text.match(/<[^<>]+>/g) || [];
    assert.deepEqual(text.match(all) || [], written, `${file}: a starter prompt is not recognized`);
    count += written.length;
  }
  assert.ok(count > 100);
}

// The starter pack, filled in, must pass. A new interface keeps its components in DESIGN.md.
await within(async (dir) => {
  cpSync(join(ROOT, "templates"), dir, { recursive: true });
  rmSync(join(dir, "COMPONENTS.md"));
  rmSync(join(dir, "OPERATIONS.md")); // the starter for a project without an HTTP API, which replaces openapi.yaml
  // Discovery: first the untouched files, then a brief with rules while every other file waits.
  const early = await run("check", dir, "--json"), brief = join(dir, "PRD.md"), untouched = readFileSync(brief, "utf8");
  assert.deepEqual([early.status, JSON.parse(early.out).ok, [...new Set(JSON.parse(early.out).specs[0].problems.map((p) => p.kind))]], [3, false, ["unfilled"]]);
  writeFileSync(brief, untouched.replace(/^\| REQ-01 .*$/m, "| REQ-01 | Book a room | BR-01 | Free room, booked | Taken |\n| REQ-02 | Cancel | BR-02 | Own booking | Refused |").replace(/^\| BR-01 .*$/m, "| BR-01 | One booking per slot | 1 | 2 | server | owner |\n| BR-02 | Only the owner cancels | own | other | server | owner |"));
  const brisk = await run("check", dir); assert.equal(brisk.status, 3, brisk.text); assert.match(brisk.text, /unfilled · REQ-02/);
  assert.equal((await run("impact", "REQ-01", dir)).status, 3); assert.equal((await run("impact", "REQ-09", dir)).status, 1);
  writeFileSync(brief, untouched);
  const file = join(dir, "TRACEABILITY.md");
  writeFileSync(file, readFileSync(file, "utf8").replace("<operationId>", "listItems, takeItem").replace("<file#/pointer>", "fixtures.json#/start"));
  const { status, text } = await run("check", dir);
  assert.equal(status, 0, `The filled starter pack fails\n${text}`);
});

// In a copy of every example: delete one linked test, then rename one operation. Both must be found where they are used.
let broken = 0;
const breaks = [
  (dir, about) => { const id = about("tests")[0], file = join(dir, "TESTS.md"); writeFileSync(file, readFileSync(file, "utf8").split("\n").filter((l) => !new RegExp(`^(\\| *|#+ )${id}\\b`).test(l)).join("\n")); return [id, "TESTS.md"]; },
  (dir, about) => { const id = about("operations")[0], file = join(dir, "openapi.yaml"); writeFileSync(file, readFileSync(file, "utf8").replace(`operationId: ${id}\n`, `operationId: ${id}Renamed\n`)); return [id, "openapi.yaml"]; },
];
await all(find(join(ROOT, "examples"), ["TRACEABILITY.md"]).flatMap((trace) => breaks.map((breakIt) => [trace, breakIt])), ([trace, breakIt]) => within(async (dir) => {
  cpSync(dirname(trace), dir, { recursive: true });
  const rule = readFileSync(trace, "utf8").match(/BR-\d+/)[0], { affected } = JSON.parse((await run("impact", rule, dir, "--json")).out);
  const [id, home] = breakIt(dir, (kind) => affected[kind].map((x) => x.id)), { status, text } = await run("check", dir);
  assert.equal(status, 1, `${relative(ROOT, trace)}: a missing ${id} was not noticed`);
  assert.match(text, new RegExp(`missing · ${id} · is not defined in ${home}[^]*TRACEABILITY.md:\\d+`));
  broken++;
}));
console.log(`Trace rules: ${cases.length} specifications judged, ${broken} broken copies of the examples noticed`);
