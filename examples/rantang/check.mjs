// Verify the Rantang blueprint without a browser: node examples/rantang/check.mjs
import { fileURLToPath } from "node:url";
import { build } from "../../studio/build.mjs";
import { openPage } from "../../scripts/studio_page.mjs";

const { Studio, open } = build(fileURLToPath(new URL(".", import.meta.url)), { check: true });
const x = Studio.project();

// The contract's success examples must be what the mock answers from fresh data.
for (const [id, o] of Object.entries(Studio.read(Studio.files).ops)) {
  const said = o.answers.find((a) => a.status === 200).body, [method, path] = o.line.split(" ");
  const got = x.prototype.api(x.prototype.scenes.change.make().db, { method, path, role: id === "listMeals" ? "Bram" : "Dewi", body: o.sent[0]?.[1] });
  if (got.status !== 200 || JSON.stringify(got.body) !== JSON.stringify(said)) open.push(`${id} answers differently from its contract example`);
}

// After a lost answer the stored choice is unknown. The phone may not call anything saved until the server answers.
const page = openPage(fileURLToPath(new URL("blueprint/index.html", import.meta.url))), { prototype } = page.Studio.project();
const footer = () => prototype.devices.phone.html(state).match(/<footer>.*<\/footer>/s)[0], expect = (ok, what) => ok || open.push(`${what}: ${footer()}`);
const pick = (meal) => prototype.act("phone", "pick", meal), confirm = () => { prototype.act("phone", "save"); page.settle(); };
let state; const begin = prototype.begin; prototype.begin = (s) => begin((state = s));
page.press("sc:change");
pick("soto"); confirm();
expect(state.db.meals.Dewi === "soto" && /disabled>Saved/.test(footer()), "a stored choice should read Saved");
page.press("drop"); pick("pecel"); confirm();
expect(state.db.meals.Dewi === "pecel" && !/disabled/.test(footer()), "a lost answer should leave the button active");
pick("soto");
expect(!/disabled|Saved/.test(footer()) && prototype.devices.phone.html(state).includes("may or may not be on the list"), "the earlier meal should not read Saved while the server may hold another one");
confirm();
expect(state.db.meals.Dewi === "soto" && /disabled>Saved/.test(footer()), "the next answer should settle the choice");

if (open.length) { console.error("Rantang check failed\n- " + open.join("\n- ")); process.exit(1); }
console.log(`Rantang: ${x.tests.results().length} tests, ${new Set(x.trace.flat()).size} linked IDs and ${Object.keys(x.boards).length} boards verified`);
