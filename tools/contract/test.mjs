// Test the generic contract rules with an invented contract: node tools/contract/test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { compare, resolve, versionProblem } from "./compare.mjs";

const contract = () => ({
  openapi: "3.0.3", info: { title: "Parcels", version: "1.0.0" },
  paths: { "/parcels": { post: {
    operationId: "sendParcel",
    parameters: [{ name: "X-Trace", in: "header", schema: { type: "string" } }],
    requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/Input" }, example: { size: "S" } } } },
    responses: {
      200: { description: "Stored", headers: { "X-Left": { required: true, schema: { type: "integer" } } }, content: { "application/json": { schema: { $ref: "#/components/schemas/Parcel" }, example: { code: "P-1", state: "SENT", fee: 500, day: "2026-01-02", note: null } } } },
      409: { description: "INVALID_STATE", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" }, example: { code: "INVALID_STATE" } } } },
    },
  } } },
  components: { schemas: {
    Input: { type: "object", additionalProperties: false, required: ["size"], properties: { size: { type: "string", enum: ["S", "L"] }, weight: { type: "integer", minimum: 1, multipleOf: 1, nullable: true } } },
    Parcel: { type: "object", additionalProperties: false, required: ["code", "state", "fee", "day", "note"], properties: { code: { type: "string" }, state: { type: "string", enum: ["SENT", "LOST"] }, fee: { type: "integer", minimum: 0, "x-unit": "IDR" }, day: { type: "string", format: "date" }, note: { type: "string", pattern: "^.", nullable: true }, via: { oneOf: [{ type: "string" }, { type: "integer" }] } } },
    Error: { type: "object", required: ["code"], properties: { code: { type: "string", enum: ["INVALID_STATE", "NOT_FOUND"] } } },
  } },
});

// [change, rule that must report it, or null when existing clients keep working]
const cases = [
  ["request field becomes required", (c, s) => s.Input.required.push("weight"), "required"],
  ["request field becomes optional", (c, s) => { delete s.Input.required; }, null],
  ["response field may be missing", (c, s) => s.Parcel.required.pop(), "required"],
  ["response field is now guaranteed", (c, s) => s.Parcel.required.push("via"), null],
  ["new optional request field", (c, s) => { s.Input.properties.gift = { type: "boolean" }; }, null],
  ["new required request field", (c, s) => { s.Input.properties.gift = { type: "boolean" }; s.Input.required.push("gift"); }, "required"],
  ["request field removed", (c, s) => { delete s.Input.properties.weight; }, "property"],
  ["new response field", (c, s) => { s.Parcel.properties.eta = { type: "string" }; s.Parcel.required.push("eta"); }, null],
  ["response field removed", (c, s) => { delete s.Parcel.properties.note; s.Parcel.required.pop(); }, "property"],
  ["request enum grows", (c, s) => s.Input.properties.size.enum.push("XL"), null],
  ["request enum shrinks", (c, s) => s.Input.properties.size.enum.pop(), "enum"],
  ["response enum grows", (c, s) => s.Parcel.properties.state.enum.push("HELD"), "enum"],
  ["response enum shrinks", (c, s) => s.Parcel.properties.state.enum.pop(), null],
  ["request stops accepting null", (c, s) => { delete s.Input.properties.weight.nullable; }, "nullable"],
  ["request starts accepting null", (c, s) => { s.Input.properties.size.nullable = true; }, null],
  ["response starts returning null", (c, s) => { s.Parcel.properties.day.nullable = true; }, "nullable"],
  ["response stops returning null", (c, s) => { delete s.Parcel.properties.note.nullable; }, null],
  ["money changes unit", (c, s) => { s.Parcel.properties.fee["x-unit"] = "IDR_CENT"; }, "money"],
  ["money unit is written down for the first time", (c, s) => { s.Input.properties.weight["x-unit"] = "GRAM"; }, null],
  ["money becomes a fraction", (c, s) => { s.Parcel.properties.fee.type = "number"; }, "type"],
  ["date becomes a timestamp", (c, s) => { s.Parcel.properties.day.format = "date-time"; }, "date"],
  ["request limit is tighter", (c, s) => { s.Input.properties.weight.maximum = 9; }, "range"],
  ["request limit is looser", (c, s) => { delete s.Input.properties.weight.minimum; }, null],
  ["response limit is looser", (c, s) => { delete s.Parcel.properties.fee.minimum; }, "range"],
  ["response variant added", (c, s) => s.Parcel.properties.via.oneOf.push({ type: "boolean" }), "type"],
  ["response variant removed", (c, s) => s.Parcel.properties.via.oneOf.pop(), null],
  ["error code added to a status", (c, s, op) => { op.responses[409].description = "INVALID_STATE, NOT_FOUND"; }, "error"],
  ["error code added in prose", (c, s, op) => { op.responses[409].description = "INVALID_STATE, or NOT_FOUND after a purge"; }, "error"],
  ["error code added as an example", (c, s, op) => { const m = op.responses[409].content["application/json"]; m.examples = { a: { value: m.example }, b: { value: { code: "NOT_FOUND" } } }; delete m.example; }, "error"],
  ["shared error code used by no status yet", (c, s) => s.Error.properties.code.enum.push("LATE"), null],
  ["error status added", (c, s, op) => { op.responses[404] = { description: "NOT_FOUND" }; }, "error"],
  ["error status removed", (c, s, op) => { delete op.responses[409]; }, null],
  ["operation removed", (c) => { c.paths = {}; }, "operation"],
  ["operation renamed", (c, s, op) => { op.operationId = "postParcel"; }, "operation"],
  ["operation added", (c, s, op) => { c.paths["/other"] = { get: { operationId: "other", responses: { 200: { description: "ok" } } } }; }, null],
  ["sign-in becomes necessary", (c) => { c.security = [{ session: [] }]; }, "operation"],
  ["optional header becomes required", (c, s, op) => { op.parameters[0].required = true; }, "required"],
  ["parameter removed", (c, s, op) => { op.parameters = []; }, "property"],
  ["parameter is written differently", (c, s, op) => { op.parameters[0].explode = true; }, "other"],
  ["new required parameter", (c, s, op) => op.parameters.push({ name: "day", in: "query", required: true, schema: { type: "string" } }), "required"],
  ["request body removed", (c, s, op) => { delete op.requestBody; }, "property"],
  ["request body becomes optional", (c, s, op) => { op.requestBody.required = false; }, null],
  ["success status removed", (c, s, op) => { delete op.responses[200]; }, "operation"],
  ["response header no longer guaranteed", (c, s, op) => { op.responses[200].headers["X-Left"].required = false; }, "property"],
  ["response is no longer JSON", (c, s, op) => { op.responses[200].content = { "text/plain": { schema: { type: "string" } } }; }, "type"],
  ["free request text is now limited to values", (c, s, op) => { op.parameters[0].schema.enum = ["a"]; }, "enum"],
  ["response values are no longer limited", (c, s) => { delete s.Parcel.properties.state.enum; }, "enum"],
  ["default value changes", (c, s) => { s.Input.properties.size.default = "L"; }, "other"],
  ["request constraint dropped", (c, s) => { delete s.Input.properties.weight.multipleOf; }, null],
  ["response constraint dropped", (c, s) => { delete s.Parcel.properties.note.pattern; }, "other"],
  ["keyword beside oneOf changes", (c, s) => { s.Parcel.properties.via.maxLength = 3; }, "other"],
  ["keyword the comparison cannot judge", (c, s) => { s.Parcel.properties.note.allOf = [{ maxLength: 3 }]; s.Input.properties.size.pattern = "^S"; }, "other"],
];
const base = resolve(contract());
for (const [name, edit, rule] of cases) {
  const next = contract();
  edit(next, next.components.schemas, next.paths["/parcels"].post);
  const result = compare(base, resolve(next));
  assert.deepEqual([...new Set(result.breaking.map((f) => f.rule))], rule ? [rule] : [], name);
  assert.ok(result.changed, `${name}: not seen as a change`);
}
// The base has no optional body and no open request, so these two start from another contract.
for (const [name, start, rule] of [
  ["request body becomes required", (c, op) => { op.requestBody.required = false; }, "required"],
  ["request refuses unknown fields", (c) => { delete c.components.schemas.Input.additionalProperties; }, "other"],
]) {
  const [first, second] = [contract(), contract()];
  start(first, first.paths["/parcels"].post);
  assert.deepEqual(compare(resolve(first), resolve(second)).breaking.map((f) => f.rule), [rule], name);
}
const text = contract();
text.paths["/parcels"].post.summary = "New words";
text.paths["/parcels"].post.responses[200].content["application/json"].example.code = "P-2";
text.components.schemas.Parcel.properties.fee.description = "Whole rupiah";
text.components.schemas.Parcel.properties.fee.example = 7;
assert.deepEqual(compare(base, resolve(text)), { breaking: [], changed: false });

const [none, small, big] = [[0, false], [0, true], [1, true]].map(([n, changed]) => ({ breaking: Array(n), changed }));
for (const [from, to, change, ok] of [
  ["1.0.0", "1.0.0", none, true], ["1.0.0", "1.0.0", small, false], ["1.0.0", "1.0.1", small, false], ["1.0.0", "1.1.0", small, true],
  ["1.0.0", "1.1.0", big, false], ["1.0.0", "2.0.0", big, true], ["0.1.0", "0.1.1", small, true], ["0.1.0", "0.1.1", big, false],
  ["0.1.0", "0.2.0", big, true], ["0.2.0", "0.1.9", none, false], ["0.9.0", "1.0.0", big, true], ["1.0", "1.1.0", none, false],
]) assert.equal(!versionProblem(from, to, change), ok, `${from} → ${to}`);

// The command itself has to fail on a bad document, a bad example and a bad case that is no longer bad.
const run = (files) => {
  const dir = mkdtempSync(join(tmpdir(), "karsa-contract-"));
  try {
    for (const [name, value] of Object.entries(files)) writeFileSync(join(dir, name), JSON.stringify(value));
    const r = spawnSync(process.execPath, [fileURLToPath(new URL("contract.mjs", import.meta.url)), "check", dir], { encoding: "utf8" });
    return [r.status, r.stdout + r.stderr];
  } finally { rmSync(dir, { recursive: true }); }
};
const edited = (edit) => { const c = contract(); edit(c, c.paths["/parcels"].post, c.components.schemas); return { "openapi.yaml": c }; };
const refused = { name: "Unknown size", schema: "Input", value: { size: "M" }, error: "/size enum" };
const shrink = { name: "Smaller", set: { "/components/schemas/Input/properties/size/enum": ["S"] }, rule: "enum" };
const good = edited(() => {});
for (const [files, status, expected] of [
  [{ ...good, "contract-cases.json": { valid: [{ name: "Small", schema: "Input", value: { size: "S" } }], invalid: [refused], breaking: [shrink] } }, 0, /3 examples and 1 data records match, 2 bad cases refused/],
  [edited((c) => { delete c.info; }), 1, /not a valid OpenAPI 3.0 document/],
  [edited((c) => { c.openapi = "3.1.0"; }), 1, /only OpenAPI 3.0/],
  [edited((c, op) => { op.requestBody.content["application/json"].example.size = "M"; }), 1, /example fails \/size enum/],
  [edited((c, op) => { delete op.responses[409].content["application/json"].example; }), 1, /409: has no example/],
  [edited((c, op) => { op.responses[409].description = "The parcel has left"; }), 0, /3 examples/],
  [edited((c, op) => { op.responses[409].description = "INVALID_STATE, TOO_LATE"; }), 1, /TOO_LATE is not in the schema/],
  [edited((c, op) => { op.responses[409].description = "NOT_FOUND"; }), 1, /INVALID_STATE is not in the description/],
  [edited((c, op, s) => { s.Parcel.properties.day.format = "dat"; }), 1, /unknown format/],
  [edited((c, op, s) => { s.Parcel.properties.via = { $ref: "#/components/schemas/Parcel" }; }), 1, /recursive schema/],
  [{ ...good, "contract-cases.json": { valid: [{ name: "Medium", schema: "Input", value: { size: "M" } }] } }, 1, /Medium: fails \/size enum/],
  [{ ...good, "contract-cases.json": { invalid: [{ ...refused, value: { size: "S" } }] } }, 1, /found no error/],
  [{ ...good, "contract-cases.json": { invalid: [{ ...refused, error: "/size required" }] } }, 1, /found \/size enum/],
  [{ ...good, "contract-cases.json": { breaking: [{ ...shrink, set: { "/components/schemas/Input/properties/size/enum": ["S", "L", "XL"] } }] } }, 1, /found none/],
  [{ ...good, "contract-cases.json": { invalids: [] } }, 1, /unknown section/],
  [{ ...edited((c, op, s) => s.Input.properties.size.enum.pop()), "openapi.accepted.yaml": contract() }, 1, /needs a higher major version than 1.0.0/],
  [{ ...edited((c, op, s) => { s.Input.properties.size.enum.pop(); c.info.version = "2.0.0"; }), "openapi.accepted.yaml": contract() }, 0, /2.0.0 is proposed, 1.0.0 is accepted, 1 breaking/],
]) {
  const [code, output] = run(files);
  assert.equal(code, status, output);
  assert.match(output, expected);
}
console.log(`Contract rules: ${cases.length + 2} changes and 12 version steps judged, 17 command runs as expected`);
