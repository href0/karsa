// Verify the team expenses without a browser: node examples/expenses/check.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "../../studio/build.mjs";
import { openPage } from "../../scripts/studio_page.mjs";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const { Studio, open } = build(here("."), { check: true }), x = Studio.project();
const expect = (ok, what) => ok || open.push(what), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const fresh = (id) => x.prototype.from(id)().db;

// Every answer in the contract is what the mock gives, and the mock gives no answer that the contract leaves out.
const ops = Studio.read(Studio.files).ops, ask = (op, role, body, db = fresh("SCR-02")) => { const [method, path] = ops[op].line.split(" "); return x.prototype.api(db, { method, path, role, body }); };
const approve = { decision: "APPROVED", reason: null }, missing = { method: "PUT", path: "/claims/C-999/decision", role: "Lia", body: approve };
const answers = {
  listClaims: [ask("listClaims", "Nadia"), ask("listClaims", "")],
  decideClaim: [ask("decideClaim", "Lia", approve), ask("decideClaim", "Lia", { decision: "REJECTED", reason: "" }), ask("decideClaim", "", approve), ask("decideClaim", "Nadia", approve), ask("decideClaim", "Lia", approve, fresh("SCR-06")), x.prototype.api(fresh("SCR-02"), missing), x.prototype.api(fresh("SCR-02"), { ...missing, path: "/claims/C-206/decision" })],
};
for (const [op, given] of Object.entries(answers)) {
  const key = (a) => JSON.stringify([a.status, a.body]), said = ops[op].answers.map(key).sort(), got = given.map(key).sort();
  expect(same(said, got), `${op}: the examples of the contract and the mock differ\n  contract ${said.filter((s) => !got.includes(s))}\n  mock ${got.filter((s) => !said.includes(s))}`);
}

// Each refusal has the words that the error mapping promises, and each code is in that table.
const domain = readFileSync(here("spec/DOMAIN.md"), "utf8"), shown = x.components["CMP-05"], plain = (html) => html.replace(/<[^>]+>/g, "|");
for (const state of shown.states) { const title = plain(shown.demo(state)).split("|").find((t) => /\S/.test(t)); expect(domain.includes(`*${title}*`), `DOMAIN.md does not hold the message “${title}”`); }

// TC-02, TC-03 and TC-07 hold the mock to the table of roles. If the table changes, they have to change too.
const rows = [...domain.matchAll(/^\| (listClaims|decideClaim) \| [^|]+\| ([^|]+) \| ([^|]+) \|/gm)].slice(0, 2).map((m) => m.slice(1));
expect(same(rows, [["listClaims", "own only, others are left out", "yes"], ["decideClaim", "no", "yes, except their own"]]), "the table of roles changed, so TC-02, TC-03 and TC-07 may no longer cover it");

// Walk every scenario on the page as a person would, up to its last step.
const page = openPage(here("blueprint/index.html")), p = page.Studio.project().prototype, begin = p.begin;
let s; p.begin = (state) => begin((s = state));
const press = (act, dev = "m") => { const seen = html(dev); expect(new RegExp(`data-act="${act}"(?![^>]*disabled)`).test(seen), `${act} cannot be pressed: ${plain(seen).replace(/\|+/g, " ")}`); page.use("stage", { act, dev }); };
const html = (dev = "m") => p.devices[dev].html(s), claim = (id) => s.db.claims.find((c) => c.id === id), wait = () => page.settle(), said = (text, dev) => expect(html(dev).includes(text), `the ${p.devices[dev || "m"].name.toLowerCase()} should read “${text}”`);
const done = (scene) => p.scenes[scene].steps.forEach((step, i) => expect(step.done(s), `${scene}: step ${i + 1} is not done`)), begun = (scene) => { page.press(`sc:${scene}`); expect(p.scenes[scene].steps.every((step) => !step.done(s)), `${scene}: a step counts as done before it began`); };

begun("own"); press("open:C-206"); expect(!/data-act="(approve|write)"/.test(html()), "the screen offers to decide an own claim");
page.press("help:past"); wait(); said("You cannot decide your own claim"); said("Ask Bayu"); expect(claim("C-206").state === "WAITING", "a refused approval changed the claim");
page.press("help:bayu"); press("open:C-206"); press("approve"); wait(); said("Approved by you"); done("own");

begun("reason"); press("open:C-205"); press("write"); expect(/data-act="reject" disabled/.test(html()), "a rejection without a reason can be sent");
const type = (value) => page.use("stage", { in: "reason", value, dev: "m" }, "input");
type("x".repeat(203)); said("Remove 3 characters"); expect(/data-act="reject" disabled/.test(html()), "a reason that is too long can be sent");
type("<b>Order</b> it at the office"); press("reject"); wait(); expect(claim("C-205").state === "REJECTED", "the rejection is not stored");
expect(!html("a").includes("Order"), "the claimant's phone knows the answer before it asks"); press("reload", "a"); said("&lt;b&gt;Order&lt;/b&gt; it at the office", "a"); done("reason");

begun("lost"); press("open:C-204"); press("approve"); page.use("stage", { act: "approve", dev: "m" }); expect(s.log.length === 1, "a second press sends the approval again while it waits");
wait(); said("No answer from the server"); expect(!/Approved|Waiting/.test(html()), "after a lost answer the screen claims to know the state");
const first = claim("C-204").decided_at; press("approve"); wait(); said("Approved by you"); expect(claim("C-204").decided_at === first, "the repeat changed the time"); press("reload", "a"); said("by Lia, 28 Dec at 09:12", "a"); done("lost");

// A rejection that got no answer keeps its text, and the text cannot change before the answer is known.
page.press("sc:reason"); press("open:C-205"); press("write"); type("Too late"); page.press("drop"); press("reject"); wait(); said("Send the rejection again"); said("Too late"); expect(/ readonly/.test(html()), "the reason can change although it may be stored"); press("reject"); wait(); said("Rejected by you");

begun("faster"); press("open:C-204"); page.press("help:faster"); press("approve"); wait(); said("decided first by someone else"); said("Rejected by Bayu"); said("The ticket is missing."); expect(!/data-act="approve"/.test(html()), "a decided claim can be approved"); done("faster");

if (open.length) { console.error("Team expenses check failed\n- " + open.join("\n- ")); process.exit(1); }
console.log(`Team expenses: ${x.tests.results().length} tests, ${Object.keys(p.scenes).length} scenarios, ${Object.values(answers).flat().length} contract answers and ${new Set(x.trace.flat()).size} linked IDs verified`);
