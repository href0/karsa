// Verify the Rantang blueprint without a browser: node examples/rantang/check.mjs
import { fileURLToPath } from "node:url";
import { build } from "../../studio/build.mjs";

const { Studio, open } = build(fileURLToPath(new URL(".", import.meta.url)), { check: true });
const x = Studio.project();

// The contract's success examples must be what the mock answers from fresh data.
for (const [id, o] of Object.entries(Studio.read(Studio.files).ops)) {
  const said = o.answers.find((a) => a.status === 200).body, [method, path] = o.line.split(" ");
  const got = x.prototype.api(x.prototype.scenes.change.make().db, { method, path, role: id === "listMeals" ? "Bram" : "Dewi", body: o.sent[0]?.[1] });
  if (got.status !== 200 || JSON.stringify(got.body) !== JSON.stringify(said)) open.push(`${id} answers differently from its contract example`);
}
if (open.length) { console.error("Rantang check failed\n- " + open.join("\n- ")); process.exit(1); }
console.log(`Rantang: ${x.tests.results().length} tests, ${new Set(x.trace.flat()).size} linked IDs and ${Object.keys(x.boards).length} boards verified`);
