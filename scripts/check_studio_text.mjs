// Text from a specification must show as text: node scripts/check_studio_text.mjs
// Every field of a new project gets a marker that would become an element if one place forgot to escape it.
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { dataFile, loadPage, readFiles } from "../studio/build.mjs";
import { openPage } from "./studio_page.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url)), dir = mkdtempSync(join(tmpdir(), "studio "));
let count = 0;
const where = {}, mark = (from) => { where[++count] = from; return `<xss-${count} a="b" c='d'>`; };

/* Markdown: headings, paragraphs, list items, table cells and code */
const markdown = (file, text) => {
  let code = false;
  return text.split("\n").map((l, i) => {
    const at = `${file} line ${i + 1}`;
    if (l.startsWith("```")) { code = !code; return l; }
    if (code && l.includes("-->")) return `${l}${/ : /.test(l) ? "" : " :"} ${mark(at)}`;
    if (!l.trim() || /^\s*\|[\s:|-]+\|\s*$/.test(l) || (code && /^stateDiagram/.test(l.trim()))) return l;
    return /^\s*\|/.test(l) ? l.replace(/\s\|(?=\s|$)/g, (bar, pos) => (l.slice(0, pos).trim() ? ` ${mark(at)}${bar}` : bar)) : `${l} ${mark(at)}`;
  }).join("\n");
};
/* Contract: every text and every name, apart from the words that OpenAPI itself defines and the name that ties a parameter to its address */
const OWN = /^(openapi|info|title|version|paths|get|put|post|patch|delete|components|schemas|responses|parameters|requestBody|content|examples?|value|summary|description|operationId|schema|\$ref|in|name|required|type|properties|application\/json|servers|url|security|tags|items|enum|format)$/;
const contract = (v, path = "openapi.yaml") => (typeof v === "string" ? (/\$ref$|\.(openapi|in|type|format)$|\.parameters\[\d+\]\.name$/.test(path) ? v : `${v} ${mark(path)}`) : Array.isArray(v) ? v.map((x, i) => contract(x, `${path}[${i}]`)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [OWN.test(k) || !/^openapi\.yaml\.(paths|components\.examples)/.test(path) ? k : `${k} ${mark(`${path}, name ${k}`)}`, contract(x, `${path}.${k}`)])) : v);

try {
  cpSync(join(ROOT, "templates/blueprint"), join(dir, "blueprint"), { recursive: true });
  cpSync(join(ROOT, "studio"), join(dir, "studio"), { recursive: true });
  const index = join(dir, "blueprint/index.html"), clean = readFiles(join(ROOT, "templates")), reader = loadPage(index, { "data.js": "" });
  const files = Object.fromEntries(Object.entries(clean).filter(([f]) => f.endsWith(".md")).map(([f, t]) => [f, markdown(f, t)]));
  files["openapi.yaml"] = JSON.stringify(contract(JSON.parse(JSON.stringify(reader.yaml(clean["openapi.yaml"])))), null, 2);
  const tokens = JSON.parse(clean["tokens.json"]);
  for (const x of [...Object.values(tokens.color), ...Object.values(tokens.dimension)]) x.role += mark("tokens.json, role");
  files["tokens.json"] = JSON.stringify(tokens);
  const odd = `NOTES ${mark("a file name")}.md`;
  files[odd] = `# Notes ${mark("title of another file")}\n\nText\n`;

  const page = openPage(index, { "data.js": dataFile(files) }), x = page.Studio.project();
  for (const key of [...Object.keys(x.boards), ...Object.keys(x.items), ...Object.keys(x.components)]) page.press(`open:${key}`);
  for (const [id, o] of Object.entries(x.items)) { if (o.kind === "scr") page.press(`trace:${id}`); (o.examples || []).forEach((_, i) => { page.press(`open:${id}`); page.press(`ex:${id}:${i}`); }); }
  for (const f of Object.keys(x.files)) page.press(`file:${f}`);
  page.press("open:tok:space.control"); page.find("a"); page.find("xss"); page.press("untrace");
  page.use("insp", { t: "hex:text.muted", value: "#123456", kind: "text" }, "input"); page.refuse(); page.press("copytok"); await new Promise(setImmediate); // the copied changes hold the role of a token

  const written = page.html.join("\n"), raw = [...new Set([...written.matchAll(/<xss-(\d+)/g)].map((m) => where[m[1]]))];
  assert.deepEqual(raw, [], "studio/ writes this specification text as markup");
  const seen = written.replace(/<pre tabindex="0">[^]*?<\/pre>/g, ""); // the file viewer shows everything, so it proves nothing about the boards
  const lost = Object.keys(where).filter((n) => !seen.includes(`&lt;xss-${n} `)).map((n) => where[n]);
  const unused = /^openapi\.yaml\.(info|components\.schemas)\.|^DESIGN\.md line 1$/; // the studio reads these files without showing this part
  assert.deepEqual(lost.filter((from) => !unused.test(from)), [], "this specification text never shows");

  // The words around a component come from its table row and from views.js: on its board, in the lists, in the inspector and in the example to try.
  const from = count, words = Object.fromEntries(["family", "title", "variant", "size", "state"].map((w) => [w, `${w} ${mark(`the ${w} of a component`)}`])), act = `go ${mark("an action")}`;
  const table = `# Look\n\n| ID | Name | Family | Variants | Sizes | States |\n|---|---|---|---|---|---|\n| CMP-01 | ${words.title} | ${words.family} | ${words.variant} | ${words.size} | ${words.state} |\n| CMP-02 | Plain | – | ${words.variant} | ${words.size} | ${words.state} |\n`;
  const views = `Studio.define(Studio.fromSpec({ components: { "CMP-01": ${JSON.stringify({ states: [words.state, "x"], variants: [["a", words.variant], ["b", "x"]], sizes: [["a", words.size], ["b", "x"]] }).slice(0, -1)}, demo: () => "<button></button>" } } }));`;
  const parts = openPage(index, { "data.js": dataFile({ "DESIGN.md": table }), "views.js": views });
  for (const key of ["open:cmp-01", "try:CMP-01", "fam:parts:0", "open:cmp-02"]) parts.press(key);
  parts.use("tryBox", { act }); parts.find("family");
  const around = [...parts.html, parts.markup("tryAct")].join("\n");
  assert.deepEqual([...around.matchAll(/<xss-(\d+)/g)].map((m) => where[m[1]]), [], "studio/ writes the words around a component as markup");
  for (let n = from + 1; n <= count; n++) assert.ok(around.includes(`&lt;xss-${n} `), `${where[n]} never shows`);

  // Token names and values reach a style element, so they are checked as values. What does not fit is left out and named.
  const bad = "red}body{display:none", tricky = JSON.parse(clean["tokens.json"]), pair = { light: "#112233", dark: "#112233" };
  Object.assign(tricky.color, { "a}b{c": pair, "<b>": pair, short: { light: "#123" }, light: { light: bad, dark: "#112233" }, dark: { light: "#112233", dark: `url(//x)${bad}` } });
  Object.assign(tricky.dimension, { "x:1;y": { value: 4 }, text: { value: `4${bad}` }, least: { value: 4, min: `0" onfocus="x` }, most: { value: 4, max: bad } });
  tricky.contrast.push(["text.default", ["surface.page"], bad]);
  const styled = openPage(index, { "data.js": dataFile({ ...clean, "tokens.json": JSON.stringify(tricky) }) }), y = styled.Studio.project();
  assert.deepEqual([Object.keys(y.tokens.color), Object.keys(y.tokens.dimension)], [Object.keys(JSON.parse(clean["tokens.json"]).color), Object.keys(JSON.parse(clean["tokens.json"]).dimension)], "a token that is not a color or a size stays in the studio");
  const css = styled.text("tok"), safe = /^(--[\w-]+:(#[0-9a-f]{6}([0-9a-f]{2})?|[\d.]+px)|color-scheme:(light|dark))$/i;
  assert.deepEqual([...css.matchAll(/\{([^{}]*)\}/g)].flatMap((m) => m[1].split(";")).filter((x) => !safe.test(x)), [], "the page's style holds something other than colors and sizes");
  assert.equal(css.replace(/\{[^{}]*\}/g, "|"), ":where(.product)|:where(.dk .product)|.product,.k-tok|.dk .product,.dk .k-tok|:root|", "the page's style has a rule that the studio did not write");
  const told = y.problems.filter((p) => p.startsWith("tokens.json")).join("\n");
  for (const name of ["a}b{c", "<b>", "short", "light", "dark", "x:1;y", "text", "least", "most", "contrast of text.default"]) assert.ok(told.includes(name), `the build does not name the token ${name}`);
  console.log(`Studio text: ${count} marked fields show as text, 10 unsafe token entries are left out and named`);
} finally { rmSync(dir, { recursive: true, force: true }); }
