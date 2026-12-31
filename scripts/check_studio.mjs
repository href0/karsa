// Verify the shared studio without a browser: node scripts/check_studio.mjs
// Projects check their own content in examples/<name>/check.mjs.
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build, dataFile, loadPage, readFiles } from "../studio/build.mjs";
import { impactOf, readSpec } from "../tools/trace/spec.mjs";
import { openPage } from "./studio_page.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url)), at = (...p) => join(ROOT, ...p), text = (...p) => readFileSync(at(...p), "utf8");

// The folder is copied on its own, so its license and notices must travel with it and no link may leave it.
assert.equal(text("studio/LICENSE"), text("LICENSE"), "studio/LICENSE differs from LICENSE");
for (const f of ["icons-license.txt", "fonts/geist-license.txt", "fonts/atkinson-hyperlegible-next-license.txt", "fonts/plus-jakarta-sans-license.txt", "fonts/literata-license.txt"]) assert.ok(existsSync(at("studio", f)), `studio/${f} is missing`);
for (const [, link] of text("studio/README.md").matchAll(/\]\(([^)]+)\)/g)) assert.ok(!link.startsWith(".."), `studio/README.md links outside the folder: ${link}`);

// No product may leak into the shared code.
const code = readdirSync(at("studio")).filter((f) => /\.(js|mjs|css)$/.test(f));
for (const f of code) for (const name of readdirSync(at("examples"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name.split("-")[0])) assert.ok(!new RegExp(`\\b${name}\\b`, "i").test(text("studio", f)), `studio/${f} names the example ${name}`);

const Studio = loadPage(at("templates/blueprint/index.html"), Object.fromEntries([...["icons", "text", "studio", "spec"].map((f) => [`../studio/${f}.js`, text("studio", `${f}.js`)]), ["data.js", "Studio.load({});"]]));
const plain = (v) => JSON.parse(JSON.stringify(v));

// The top bar once made pages wider than a phone. Only a browser can measure that, so this keeps the three rules that prevent it.
const css = text("studio/studio.css");
for (const rule of [/body \{[^}]*grid-template: [^;]*\/ minmax\(0, 1fr\)/, /#bar h1 \{[^}]*min-width: 0; overflow: hidden/, /\.k-seg\[hidden\] \{ display: none; \}/]) assert.match(css, rule, "the top bar can push a narrow page sideways");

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

// A column holds one kind of ID and text in other columns links nothing. A name that no file defines stays in its row, so that the canvas can say so.
const head = "| Requirement | Rule | Operation | Test | Owner |\n|---|---|---|---|---|\n", api = 'openapi: 3.0.3\npaths:\n  /a:\n    get: { operationId: getA, responses: {} }\n';
const odd = Studio.read({ "PRD.md": "| ID | Text |\n|---|---|\n| REQ-01 | a |\n| REQ-02 | b |\n| BR-01 | c |\n| BR-02 | d |\n", "TESTS.md": "## TC-01 · x\n- A: b\n", "openapi.yaml": api, "TRACEABILITY.md": `${head}| REQ-01 | BR-01 | getA | TC-01 | Whoever owns BR-02 |\n| REQ-02 | – | getB | TC-09 | x |\n` });
assert.deepEqual(plain([odd.trace, odd.problems]), [[["REQ-01", "BR-01", "getA", "TC-01"], ["REQ-02", "getB", "TC-09"]], ["the trace names getB, which no file defines", "the trace names TC-09, which no file defines", "BR-02 is not linked in TRACEABILITY.md"]]);

// The canvas and `trace.mjs impact` give the same answer for every ID of every example. Lereng passes its own rows, the others are read from files.
const template = at("templates/blueprint/index.html"), blank = "Studio.define(Studio.fromSpec({}));";
// Compare both rendered operations, including their trace links, across serializer choices.
{
  const response = "{description: Denied, content: {application/json: {schema: {type: string}, example: unauthorized}}}";
  const doc = (a, b) => `openapi: 3.0.3
paths:
  /a:
    get:
      operationId: getA
      responses:
        '401': ${a}
  /b:
    get:
      operationId: getB
      responses:
        '401': ${b}
components:
  responses:
    Denied: ${response}`;
  function inspect(source) {
    const files = { "openapi.yaml": source, "TRACEABILITY.md": head + "| REQ-01 | BR-01 | getA, getB | TC-01 | Team |\n" };
    Studio.load(files);
    const { boards, trace, items } = Studio.fromSpec();
    const { ops } = Studio.read(files);
    assert.deepEqual(Object.keys(ops), ["getA", "getB"]);
    const html = Object.keys(ops).map(id => {
      const rendered = boards[`op-${id.toLowerCase()}`].html();
      assert.match(rendered, /401/);
      assert.equal(ops[id].answers[0].body, "unauthorized");
      const sample = items[id].examples[0].run();
      assert.equal(sample.status, 401);
      assert.equal(sample.reply, "unauthorized");
      return { rendered, sample };
    });
    return plain({ api: Studio.yaml(source), ops, trace, html });
  }
  for (const value of [response, "{$ref: '#/components/responses/Denied'}"]) {
    const expanded = doc(value, value), control = inspect(expanded);
    assert.deepEqual(inspect(JSON.stringify(control.api)), control);
    assert.deepEqual(inspect(doc(`&id001 ${value}`, "*id001")), control);
    const block = value.slice(1, -1).replace(", content:", "\n          content:");
    assert.deepEqual(inspect(doc(`&id001\n          ${block}`, "*id001")), control);
  }
  assert.deepEqual(plain(Studio.yaml("x: [&a {id: 1}, *a]")), { x: [{ id: 1 }, { id: 1 }] });
  const bomb = ["x0: &v0 {a: 1}", ...Array.from({ length: 24 }, (_, i) => `x${i+1}: &v${i+1} {a: *v${i}, b: *v${i}}`)].join("\n");
  for (const [source, reason] of [["a: *missing", "undefined"], ["a: &x\n  next: *x", "recursive"], ["a: &a {id: 1}\nb: {<<: *a}", "merge"], [bomb, "limit"]]) {
    const { problems } = Studio.read({ "openapi.yaml": source });
    assert.match(problems.join("\n"), new RegExp("openapi.yaml, line [0-9]+: .*" + reason + ".*inline"));
  }
  assert.throws(() => Studio.yaml("again: *id001"), /undefined/);
  const actions = "{get: {operationId: getA, responses: {'200': {description: OK}}}}";
  const prefix = `x-actions: &actions ${actions}\npaths:\n  /a:`;
  for (const value of ["[*actions]", actions, "*actions"]) {
    for (const entry of [`\n    <<: ${value}`, ` {<<: ${value}}`]) {
      const { problems } = Studio.read({ "openapi.yaml": prefix + entry });
      assert.match(problems.join("\n"), /openapi\.yaml, line [34]: unsupported merge key.*inline/, entry);
    }
  }
  for (const entry of ["\n  '<<': *actions", ' {"<<": *actions}']) {
    assert.deepEqual(plain(Studio.yaml(`a: &actions {id: 1}\nb:${entry}`).b), { "<<": { id: 1 } });
  }
  const external = "{$ref: 'https://example.invalid/data.yaml'}";
  for (const source of [
    doc(response, response).replace("operationId: getA", `operationId: getA\n      parameters: [${external}]`),
    doc(response.replace("example: unauthorized", `examples: {remote: ${external}, local: {value: unauthorized}}`), response),
  ]) {
    const { ops, problems } = Studio.read({ "openapi.yaml": source });
    assert.deepEqual(Object.keys(ops), ["getA", "getB"], problems.join("\n"));
    assert.equal(ops.getA.answers[0].body, "unauthorized");
  }
  const remote = "{$ref: 'https://example.invalid/other.yaml#/components/responses/Denied'}";
  assert.equal(Studio.read({ "openapi.yaml": doc(remote, remote) }).ops.getA.answers[0].body, undefined);
}
const pages = { "raka-pos": ["", at("examples/raka-pos/blueprint/index.html")], "clinic-booking": ["", template, true], rantang: ["spec", at("examples/rantang/blueprint/index.html")], expenses: ["spec", at("examples/expenses/blueprint/index.html")], lereng: ["spec", at("examples/lereng/studio/index.html")] };
let compared = 0;
for (const [name, [folder, index, bare]] of Object.entries(pages)) {
  const spec = await readSpec(at("examples", name, folder)), shared = Object.fromEntries(["icons", "text", "studio", "spec"].map((f) => [`../studio/${f}.js`, text("studio", `${f}.js`)]));
  const page = loadPage(index, bare ? { ...shared, "data.js": dataFile(readFiles(at("examples", name))), "views.js": blank } : {}), x = page.project();
  for (const [id, { kind }] of spec.defined) {
    if (!["REQ", "BR", "SCR", "operation", "TC"].includes(kind)) continue;
    const found = impactOf(spec, id), seen = page.impact(id), of = (k) => found.affected[k].map((a) => a.id).sort(), not = (k) => plain(seen[k]).filter((o) => o !== id).sort();
    assert.deepEqual({ req: not("req"), br: not("br"), scr: not("scr"), op: not("op"), tc: not("tc") }, { req: of("requirements"), br: of("rules"), scr: of("screens"), op: of("operations"), tc: of("tests") }, `${name}: the canvas and trace.mjs disagree about ${id}`);
    assert.equal(id in x.leftOut, !!found.leftOut, `${name}: the canvas and trace.mjs disagree about leaving out ${id}`);
    compared++;
  }
}

// Closing a filter brings the view back, with the key and with the button, also after a second ID and after the reader moved.
for (const close of [(p) => p.key("Escape"), (p) => p.press("untrace")]) {
  const p = openPage(at("examples/lereng/studio/index.html"));
  p.press("open:scr-04"); p.press("in"); p.press("in");
  const place = p.view(), side = p.markup("insp");
  p.press("open:BR-03"); assert.match(p.markup("imp"), /Dampak BR-03: 1 kebutuhan, 4 layar, 1 operasi, 2 tes, 2 komponen</);
  p.press("all"); p.press("open:BR-04"); p.press("out");
  assert.notEqual(p.view(), place);
  close(p);
  assert.deepEqual([p.view(), p.markup("insp")], [place, side], "closing a filter does not bring the view back");
  p.press("open:BR-03"); p.press("all"); p.press("open:scr-02");
  const chosen = p.view(); p.key("Escape");
  assert.equal(p.view(), chosen, "a screen that is chosen during a filter does not keep its place");
}

// The canvas and the prototype agree. A screen looks the same on its board and on its device, the walk that a person makes ends in the drawn screens, and the mock allows exactly what the canvas says that a role may do.
const drawn = ["lereng", "rantang", "expenses"].map((name) => [name, pages[name][1]]);
let walked = 0;
for (const [name, index] of drawn) {
  const x = openPage(index).Studio.project(), { from, devices } = x.prototype, inner = (html) => html.replace(/^<div class="(?:dk)?">([\s\S]*)<\/div>$/, "$1");
  for (const [key, b] of Object.entries(x.boards)) {
    const make = b.kind === "scr" && from(b.id); if (!make) continue;
    const state = make(), dev = state.dev || Object.keys(devices)[0], html = b.html();
    // The first drawing of Rantang shows a meal that was picked but not sent, which no start of the prototype has.
    if (name === "rantang" && b.id === "SCR-01") { state.phone.pick = "pecel"; assert.ok(html.includes("Change my choice")); }
    assert.ok([html, inner(html)].includes(devices[dev].html(state)), `${name}: the board ${key} differs from the prototype`); walked++;
  }
}
{
  const p = openPage(at("examples/lereng/studio/index.html")), x = p.Studio.project(), begin = x.prototype.begin, { from, devices, api } = x.prototype;
  let state; x.prototype.begin = (s) => begin((state = s));
  const act = (name) => p.use("stage", { act: name, dev: "c" }), type = (field, value) => p.use("stage", { in: field, value, dev: "c" }, "input"), show = () => devices.c.html(state), drawn = (id) => { const s = from(id)(); return devices.c.html(s); };
  const both = (code) => { const { goods, deposit } = state.db.bookings.find((b) => b.code === code); return `${goods} ${deposit}`; }, sent = (op) => state.log.filter((l) => l.op === op).length;
  const gone = (html) => html.replace(/<[^>]+>/g, " ");

  // Hand-over: a short amount is refused in the field, corrected, and only then the gear may leave.
  p.press("sc:penuh"); p.use("stage", { act: "next", dev: "r" }); p.use("stage", { act: "book", dev: "r" }); p.settle();
  for (const [d, { width }] of Object.entries(devices)) assert.ok(p.html.some((h) => h.includes(`data-dev="${d}" style="width:${width}px"`)), `device ${d} may grow beyond its width`);
  const mine = state.mine, due = state.db.bookings.find((b) => b.code === mine); assert.ok(mine);
  p.press("help:ambil"); assert.equal(both(mine), "BOOKED NONE");
  type("pay", "1000"); assert.match(show(), /data-error/); assert.match(show(), /aria-invalid="true"/); assert.match(show(), /data-act="paid" disabled/);
  type("pay", String(due.rent + due.deposit_amount)); assert.doesNotMatch(show(), /data-error/); assert.doesNotMatch(show(), /data-act="paid" disabled/);
  act("paid"); act("paid"); assert.match(show(), /aria-busy="true"/); p.settle(); assert.equal(sent("recordPayment"), 1, "a second press sends the payment again");
  assert.equal(both(mine), "BOOKED HELD"); assert.match(show(), /data-act="hand" disabled/);
  due.units.forEach((u) => act(`tick:${u}`)); act("hand"); act("hand"); p.settle(); assert.equal(sent("handOver"), 1); assert.equal(both(mine), "OUT HELD");
  // Return: the gear is back while the money stays held, also after a refused deduction. Only the owner may go above the limit.
  p.press("help:kembali"); act("back"); act("back"); p.settle(); assert.equal(sent("returnGear"), 1); assert.equal(both(mine), "RETURNED HELD");
  type("dmg", "150000"); act("settle"); act("settle"); p.settle(); assert.equal(sent("settleDeposit"), 1); assert.equal(both(mine), "RETURNED HELD");
  assert.match(gone(show()), /Perlu persetujuan pemilik/); assert.match(show(), /data-act="settle" disabled/);
  p.press("role:pemilik"); act("settle"); p.settle(); assert.equal(both(mine), "RETURNED SETTLED");

  // The same steps on the bookings that the canvas shows end in the drawn screens.
  p.press("sc:potongan"); act("back"); p.settle(); act("dmg:50000"); assert.equal(show(), drawn("SCR-04"), "SCR-04 differs from the prototype after its steps");
  act("dmg:150000"); act("settle"); p.settle(); assert.equal(show(), drawn("SCR-05"), "SCR-05 differs from the prototype after its steps");
  act("tab:serah"); act("pick:L-0402"); for (const u of ["T4-1", "CR-1", "CR-2"]) act(`tick:${u}`);
  assert.match(show(), /3 dari 3/); assert.match(drawn("SCR-03"), /3 dari 3/);

  // The table of roles on the canvas, one operation at a time.
  const rows = [...x.boards.rules.html().matchAll(/<tr data-id="(\w+)">(.*?)<\/tr>/g)].map(([, op, cells]) => [op, [...cells.matchAll(/<td>(.*?)<\/td>/g)].slice(1).map(([, c]) => gone(c).trim())]);
  assert.equal(rows.length, Object.values(x.boards).filter((b) => b.kind === "op").length, "an operation has no row in the table of roles");
  for (const [op, cells] of rows) for (const [i, role] of ["penyewa", "petugas", "pemilik"].entries()) {
    const [, method, path] = x.boards[`op-${op.toLowerCase()}`].html().match(/class="k-path"><b class="(\w+)">\w+<\/b>([^<]+)</), ask = (body, db = from("SCR-04")().db) => api(db, { role, method, path: path.replace("{code}", "L-0398"), key: "k", body });
    assert.equal(ask({}).body.code === "FORBIDDEN", cells[i] === "Tidak", `${op}: the canvas says ${cells[i]} to ${role}, the mock disagrees`);
    const limit = cells[i].match(/^≤ Rp([\d.]+)$/); if (!limit) { if (op === "settleDeposit" && cells[i] === "Boleh") assert.equal(ask({ damage_fee: 150000 }).status, 200); continue; }
    const most = +limit[1].replace(/\./g, "");
    assert.equal(ask({ damage_fee: most }).status, 200); assert.equal(ask({ damage_fee: most + 1 }).body.code, "OWNER_APPROVAL_REQUIRED");
  }
}

// Every component of a drawn project can be tried in every state, variant and size. Trying changes neither the running scenario nor a board, and starting over brings the example back.
let tried = 0;
for (const [name, index] of drawn) {
  const p = openPage(index), x = p.Studio.project(), begin = x.prototype.begin, boards = () => JSON.stringify(Object.values(x.boards).map((b) => b.html()));
  let state; x.prototype.begin = (s) => begin((state = s));
  p.press(`sc:${x.prototype.first}`);
  const data = () => JSON.stringify(state), before = data(), drawn = boards(), box = () => p.markup("tryBox");
  assert.ok(before.length > 200, `${name}: the scenario did not start`);
  for (const [id, c] of Object.entries(x.components)) {
    p.press(`open:${id}`); assert.ok(p.markup("insp").includes(`data-k="try:${id}"`), `${name}: ${id} has no button to try it`);
    p.press(`try:${id}`);
    for (const [i, s] of c.states.entries()) for (const v of (c.variants || [0]).keys()) for (const z of (c.sizes || [0]).keys()) {
      p.press(`try-state:${i}`); if (c.variants) p.press(`try-variant:${v}`); if (c.sizes) p.press(`try-size:${z}`);
      const start = box(), where = `${name}: ${id} in state ${s}`;
      assert.ok(start.includes(c.demo(s, c.variants?.[v][0], c.sizes?.[z][0])), `${where} differs from its board`);
      const acts = [...start.matchAll(/<(?:button|input)\b[^>]*>/g)].map(([tag]) => tag).filter((tag) => !/ disabled/.test(tag)).map((tag) => ({ act: tag.match(/data-act="([^"]*)"/)?.[1] }));
      for (const { act } of acts) { p.use("tryBox", act === undefined ? {} : { act }); p.settle(); assert.ok(!/undefined|NaN/.test(box()), `${where} breaks after ${act || "a press"}`); p.press("try-reset"); assert.equal(box(), start, `${where} does not start over`); }
      for (const [, field] of start.matchAll(/data-in="([^"]*)"/g)) for (const value of ["", "1", "<b>", "9999999"]) { p.use("tryBox", { in: field, value }, "input"); assert.ok(!/undefined|NaN|<b>/.test(box()), `${where} breaks after typing ${value}`); p.press("try-reset"); assert.equal(box(), start); }
      tried++;
    }
  }
  assert.equal(data(), before, `${name}: trying a component changed the running scenario`);
  assert.equal(boards(), drawn, `${name}: trying a component changed a board`);
}
{
  // What the examples show: a pending control, an invalid amount and its correction, and a message that only names the action.
  const p = openPage(at("examples/lereng/studio/index.html")), box = () => p.markup("tryBox");
  p.press("try:CMP-01"); p.use("tryBox", {}); assert.match(box(), /disabled aria-busy="true"/); p.settle(); assert.doesNotMatch(box(), /aria-busy/);
  p.use("tryBox", {}); p.press("try-reset"); const start = box(); p.settle(); assert.equal(box(), start, "a late answer reaches an example that started over");
  p.press("try:CMP-02"); p.use("tryBox", { in: "pay", value: "300000" }, "input"); assert.match(box(), /value="300\.000"[^]*aria-invalid="true"[^]*Kurang Rp75\.000/);
  p.use("tryBox", { in: "pay", value: "400000" }, "input"); assert.match(box(), /Kembalian Rp25\.000/); assert.doesNotMatch(box(), /aria-invalid/);
  p.press("try:CMP-10"); p.use("tryBox", { act: "retry" }); assert.match(p.markup("tryAct"), /<code>retry<\/code>/);
}

// Token edits: a copy of the changes, put into the project's own tokens, draws what the preview showed. A value that is no color changes nothing, and undo and reset go back.
{
  const same = (a, b) => assert.equal(a.toLowerCase(), b.toLowerCase()), rantang = readFiles(at("examples/rantang")), source = readFileSync(at("examples/lereng/studio/tokens.js"), "utf8");
  const merge = (all, changes) => { const out = structuredClone(all); for (const g of ["color", "dimension"]) for (const [k, v] of Object.entries(changes[g] || {})) out[g][k] = { ...out[g][k], ...v }; return out; };
  const projects = [
    ["lereng", at("examples/lereng/studio/index.html"), "accent.now", "accent.on", (x) => ({ "tokens.js": `const TOKENS = ${JSON.stringify(merge(new Function(`${source};return TOKENS`)(), x))};` })],
    ["rantang", at("examples/rantang/blueprint/index.html"), "action.primary", "action.on", (x) => ({ "data.js": dataFile({ ...rantang, "tokens.json": JSON.stringify(merge(JSON.parse(rantang["tokens.json"]), x)) }) })],
  ];
  for (const [name, index, color, on, apply] of projects) {
    const p = openPage(index), type = (t, value, kind = "text") => { p.use("insp", { t, value, kind }, "input"); p.use("insp", { t, value, kind }, "change"); p.settle(); }, look = () => p.text("tok"), start = look();
    p.press(`open:tok:${color}`);
    const own = JSON.parse(p.Studio.project().files["tokens.json"]()), copyNow = async () => { p.press("copytok"); await new Promise(setImmediate); return JSON.parse(p.copied.at(-1)); };
    for (const bad of ["", "red", "#12345", "#1234567", "#GG0000", "<b>", "url(x)"]) { type(`hex:${color}`, bad); assert.equal(look(), start, `${name}: ${JSON.stringify(bad)} is taken as a color`); }
    assert.deepEqual(plain(p.Studio.tokenChanges()), {});
    type(`hex:${color}`, "#0a7a3c"); const one = look(); assert.notEqual(one, start);
    type("radius.control", "3", "range"); type("hex:surface.page", "#fffbea");
    const doc = await copyNow(), dark = own.color[color].dark;
    assert.deepEqual(doc.color[color], { ...own.color[color], light: "#0A7A3C", dark }, `${name}: the copy is not an entry of tokens.json`);
    assert.deepEqual(doc.dimension, { "radius.control": { ...own.dimension["radius.control"], value: 3 } });
    assert.deepEqual(Object.keys(doc.color).sort(), [color, "surface.page"].sort(), `${name}: the copy holds more than what changed`);
    same(openPage(index, apply(doc)).text("tok"), look());
    type("radius.control", "999", "range"); assert.ok(!p.Studio.tokenChanges().dimension, `${name}: the copy holds a size outside its limits`); p.press("undo");
    p.press("undo"); p.press("undo"); assert.equal(look(), one, `${name}: undo does not go back`);
    p.press("reset"); assert.equal(look(), start, `${name}: reset does not restore the tokens`); assert.deepEqual(plain(p.Studio.tokenChanges()), {});
    p.press("undo"); assert.equal(look(), one, `${name}: a reset cannot be undone`);

    // A pair below its target is named in the copy, for the theme that was edited.
    p.press("reset"); type(`hex:${color}`, own.color[on].light); const low = await copyNow();
    assert.ok(low.belowTarget.some((x) => x.pair.join() === (name === "lereng" ? [color, on] : [on, color]).join() && x.theme === "light" && x.ratio === 1 && x.target === 4.5), `${name}: the copy hides a pair below its target`);
    assert.ok(low.belowTarget.every((x) => x.theme === "light")); assert.match(p.text("say"), /belowTarget/); assert.match(p.markup("insp"), /class="k-low"/);
    if (name === "rantang") assert.equal(openPage(index, apply(low)).Studio.project().problems.length, low.belowTarget.length, "the build and the copy disagree about pairs below their target");
    p.refuse(); p.press("copytok"); await new Promise(setImmediate); assert.match(p.markup("dlg"), /&quot;belowTarget&quot;/, `${name}: a refused copy shows nothing`);
    p.press("file:PRD.md"); assert.doesNotMatch(p.markup("dlg"), /&quot;belowTarget&quot;/);
  }
}

// Families, variants and sizes come from the component table. A project without them keeps one plain list, and a table that promises more than is drawn is an open point.
{
  const scripts = Object.fromEntries(["icons", "text", "studio", "spec"].map((f) => [`../studio/${f}.js`, text("studio", `${f}.js`)]));
  const load = (table, components = "") => openPage(template, { ...scripts, "data.js": dataFile({ "DESIGN.md": `# Look\n\n${table}`, "COMPONENTS.md": "# Inventory\n\nText\n" }), "views.js": `Studio.define(Studio.fromSpec({ components: { ${components} } }));` });
  const mixed = load("| ID | Name | Kelompok | Sizes | States |\n|---|---|---|---|---|\n| CMP-01 | Button | Actions | Small, large | Default, busy |\n| CMP-02 | Badge | – | – | – |\n| CMP-03 | Field | Actions | – | Default |\n", '"CMP-01": { states: ["Default", "Pressed"], sizes: [["s", "Small"]], demo: (s, v, z) => `<button>${s} ${z}</button>` }'), x = mixed.Studio.project();
  assert.deepEqual(plain(x.sections.parts.groups.map((g) => [g.title, g.rows.flat()])), [["Actions", ["cmp-01", "cmp-03"]], ["Not grouped", ["cmp-02"]], ["", ["components"]]]);
  assert.deepEqual(plain(x.problems), ["CMP-01 lists the state busy in DESIGN.md, which views.js does not draw", "CMP-01 draws the state Pressed, which DESIGN.md does not list", "CMP-01 lists the size large in DESIGN.md, which views.js does not draw"]);
  mixed.press("open:cmp-01"); assert.match(mixed.markup("list"), /data-k="fam:parts:0">Actions<[^]*CMP-01[^]*CMP-03[^]*data-k="fam:parts:1">Not grouped<[^]*CMP-02/); assert.match(mixed.markup("insp"), /data-k="try:CMP-01"[^]*Sizes<\/h3><p>Small<[^]*Family<\/h3><p>Actions</);
  mixed.press("fam:parts:0"); assert.ok(!/NaN|Infinity/.test(mixed.view()), "a family loses the canvas");
  mixed.press("open:cmp-03"); assert.ok(!mixed.markup("insp").includes("try:"), "a component that is not drawn offers to be tried"); assert.match(mixed.markup("insp"), /States<\/h3><p>Default</);
  mixed.find("actions"); assert.match(mixed.markup("list"), /CMP-01[^]*CMP-03/);
  const bare = load("| ID | Name |\n|---|---|\n| CMP-01 | Button |\n| CMP-02 | Badge |\n").Studio.project();
  assert.deepEqual(plain([bare.sections.parts.groups ?? null, bare.sections.parts.rows.flat(), bare.problems]), [null, ["cmp-01", "cmp-02", "components"], []]);
}

// Every reason for a missing link is told where the reader meets it.
{
  const files = { "PRD.md": "# Gaps\n\n| ID | Text |\n|---|---|\n| REQ-01 | a |\n| REQ-02 | b |\n| BR-01 | c |\n| BR-02 | d |\n| OQ-01 | Does BR-01 apply to BR-77? |\n", "DESIGN.md": "| Screen | Job |\n|---|---|\n| SCR-01 One | a |\n| SCR-02 Two | b |\n", "TESTS.md": "## TC-01 · x\n- A: b\n", "openapi.yaml": api, "TRACEABILITY.md": `${head.replace("| Owner |\n", "| Screen |\n")}| REQ-01 | BR-01 | getA, getB | TC-01 | SCR-01 |\n| REQ-02 | – | – | – | SCR-01 |\n\n| ID | Reason |\n|---|---|\n| SCR-02 | Shown <b>later</b>, see BR-01 |\n` };
  const p = openPage(template, { ...Object.fromEntries(["icons", "text", "studio", "spec"].map((f) => [`../studio/${f}.js`, text("studio", `${f}.js`)])), "data.js": dataFile(files), "views.js": blank });
  const says = (id, ...parts) => { p.press(`open:${id}`); if (id.startsWith("SCR")) p.press(`trace:${id}`); const bar = p.markup("imp"), side = p.markup("insp"); for (const t of parts) { assert.ok(bar.includes(t), `the bar for ${id} does not say "${t}": ${bar}`); assert.ok(side.replace(/<[^>]+>/g, "").includes(t), `the inspector for ${id} does not say "${t}"`); } p.press("untrace"); };
  says("BR-01", "It is linked to getB, but no file defines getB.");
  says("getB", "No file defines this ID. It is named together with REQ-01, BR-01, getA, TC-01, SCR-01.");
  says("BR-77", "No file defines this ID. It is named together with OQ-01.");
  says("BR-02", "No row of the trace table holds this ID.");
  says("SCR-02", "Left out of the trace table on purpose. Shown &lt;b&gt;later&lt;/b&gt;, see BR-01");
  says("REQ-02", "No rule shares a trace row with it.", "No operation shares a trace row with it.");
  says("OQ-01", "Open decisions are not in the trace table.");
  p.press("open:REQ-02"); assert.match(p.markup("imp"), /The inspector gives 1 more reason\./);
  const board = p.Studio.project().boards["missing-links"].html().replace(/<[^>]+>/g, " ");
  for (const id of ["getB", "BR-77", "BR-02", "SCR-02", "REQ-02"]) assert.ok(board.includes(` ${id} `), `the board leaves out ${id}`);
  assert.ok(board.includes("3 IDs are not linked correctly."));
  assert.match(p.html.find((h) => h.includes('id="wires"')), /<b>SCR-02<\/b> Two <em class="left">left out on purpose<\/em>/);
  p.press("open:BR-77"); p.press("fithit"); assert.ok(!/NaN|Infinity/.test(p.view()), "a filter without a lit board loses the canvas");
  p.find("getb"); assert.match(p.markup("list"), /getB<\/small><span>not defined/);
}

// A new project made from the templates builds, goes stale after an edit and names a broken link.
const fresh = mkdtempSync(join(tmpdir(), "studio "));
try {
  cpSync(at("templates"), join(fresh, "spec"), { recursive: true });
  cpSync(at("templates/blueprint"), join(fresh, "blueprint"), { recursive: true });
  rmSync(join(fresh, "spec/blueprint"), { recursive: true });
  cpSync(at("studio"), join(fresh, "studio"), { recursive: true });
  const first = build(fresh), boards = Object.keys(first.Studio.project().boards);
  for (const key of ["scr-01", "cmp-01", "tokens", "op-listitems"]) assert.ok(boards.includes(key), `a new project has no ${key} board`);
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
  assert.match(breaks(art.replace("html: () => list(", "html: () => absent + list(")), /board scr-01 cannot be drawn, views\.js line \d+: absent is not defined/);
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
console.log(`Studio: ${compared} IDs of ${Object.keys(pages).length} examples linked as in trace.mjs, ${code.length} files, ${shape(words.en).length} words in two languages and a new project verified, token edits of 2 examples copied and applied, ${walked} boards equal to the prototype, ${tried} examples tried without changing a scenario`);
