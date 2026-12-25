// Test the provider runner with an invented contract and a server that can misbehave: node tools/provider/test.mjs
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const json = (schema, example) => ({ content: { "application/json": { schema, example } } });
const seat = { type: "object", additionalProperties: false, required: ["id", "taken_by"], properties: { id: { type: "string" }, taken_by: { type: "string", nullable: true } } };
const refusal = (...codes) => ({ description: codes.join(", "), ...json({ type: "object", required: ["code"], properties: { code: { type: "string", enum: ["TAKEN", "UNKNOWN", "UNREADABLE"] } } }, { code: codes[0] }) });
const parameters = [{ name: "id", in: "path", required: true, schema: { type: "string" } }];
const contract = {
  openapi: "3.0.3", info: { title: "Seats", version: "2.1.0" }, servers: [{ url: "/v1" }],
  paths: {
    "/seats/{id}": { get: { operationId: "getSeat", parameters, responses: { 200: { description: "Seat", ...json(seat, { id: "a 1", taken_by: null }) }, 404: refusal("UNKNOWN") } } },
    "/seats/{id}/take": { post: { operationId: "takeSeat", parameters, requestBody: json({ type: "object" }, {}), responses: { 200: { description: "Seat", ...json(seat, { id: "a 1", taken_by: "ana" }) }, 400: refusal("UNREADABLE"), 404: refusal("UNKNOWN"), 409: refusal("TAKEN") } } },
    "/seats/{id}/free": { post: { operationId: "freeSeat", parameters, responses: { 204: { description: "Free again" } } } },
  },
};
const cases = () => ({
  reset: "/reset", identities: { ana: { Authorization: "test ana" }, ben: { Authorization: "test ben" } }, path: { id: "a 1" },
  read: { seat: { call: "getSeat", as: "ana" } }, returns: "seat", seeds: { free: { seats: [{ $from: "data.json#/free" }] }, taken: { seats: [{ $from: "data.json#/free", taken_by: "ben" }] } },
  cases: [
    { id: "TC-01", name: "Take a free seat", seed: "free", steps: [
      { call: "takeSeat", as: "ana", body: {}, status: 200, match: { taken_by: "ana" }, stored: { seat: { taken_by: "ana" } } },
      { call: "takeSeat", as: "ben", body: {}, status: 409, code: "TAKEN" },
      { call: "freeSeat", as: "ana", status: 204, stored: { seat: { taken_by: null } } }] },
    { id: "TC-02", name: "Refusals", seed: "taken", steps: [
      { call: "takeSeat", as: "ana", path: { id: "z" }, body: {}, status: 404, code: "UNKNOWN" },
      { call: "takeSeat", as: "ana", raw: "{", status: 400, code: "UNREADABLE" },
      { call: "takeSeat", as: "ana", body: {}, pad: 101, status: 400, code: "UNREADABLE" }, { call: "takeSeat", as: "ana", body: {}, pad: 100, status: 409 }] },
    { id: "TC-03", name: "Two at once", seed: "free", repeat: 3, steps: [
      { together: [{ call: "takeSeat", as: "ana", body: {} }, { call: "takeSeat", as: "ben", body: {} }], outcomes: [{ status: 409, code: "TAKEN" }, { status: 200 }] }] },
  ],
});

// A small server. `fault` names the one thing it does wrong.
let seats = {}, fault = "", asked = [];
const app = createServer(async (request, response) => {
  let body = "";
  for await (const part of request) body += part;
  const answer = (status, value, type = "application/json") => { response.writeHead(status, value === undefined ? {} : { "Content-Type": type }); response.end(value === undefined ? "" : typeof value === "string" ? value : JSON.stringify(value)); };
  if (request.url === "/v1/reset") { if (fault === "no reset") return answer(404); if (fault === "bad seed") return answer(400); seats = Object.fromEntries(JSON.parse(body).seats.map((s) => [s.id, s])); return answer(204); }
  const [, id, action] = request.url.match(/^\/v1\/seats\/([^/]+)(?:\/(\w+))?$/), found = seats[decodeURIComponent(id)], who = request.headers.authorization?.split(" ")[1];
  if (action) asked.push(`${who} ${action}`);
  if (!found) return answer(404, { code: "UNKNOWN" });
  if (!action) return answer(200, found);
  if (action === "free") { found.taken_by = null; return answer(204); }
  if (body.length > 100 || !body.startsWith("{}")) { if (fault === "side effect") found.taken_by = "x"; return answer(400, { code: "UNREADABLE" }); }
  const free = found.taken_by === null;
  if (fault === "race") await new Promise((done) => setTimeout(done, 20));
  if (!free && fault === "wrong status") return answer(404, { code: "UNKNOWN" });
  if (!free && fault === "undeclared status") return answer(418, { code: "TAKEN" });
  if (!free && fault === "wrong code") return answer(409, { code: "UNKNOWN" });
  if (!free) return answer(409, { code: "TAKEN" });
  if (fault === "hang up") return request.socket.destroy();
  if (fault === "says but does not store") return answer(200, { ...found, taken_by: who });
  found.taken_by = who;
  if (fault === "stores something else") { found.taken_by = "x"; return answer(200, { ...found, taken_by: who }); }
  if (fault === "extra field") return answer(200, { ...found, secret: 1 });
  if (fault === "missing field") return answer(200, { id: found.id });
  if (fault === "not JSON") return answer(200, "fine");
  if (fault === "wrong type") return answer(200, found, "text/plain");
  if (fault === "redirect") { response.writeHead(307, { Location: "/v1/seats/a%201" }); return response.end(); }
  return answer(200, found);
});
await new Promise((done) => app.listen(0, "127.0.0.1", done));
const url = `http://127.0.0.1:${app.address().port}/v1`, dir = mkdtempSync(join(tmpdir(), "provider-")), tool = fileURLToPath(new URL("provider.mjs", import.meta.url));
const runner = (...args) => new Promise((done) => execFile(process.execPath, [tool, ...args], (error, out, err) => done({ code: error ? error.code : 0, out, err })));
const save = (change = () => {}) => { const c = cases(); change(c); writeFileSync(join(dir, "provider-cases.json"), JSON.stringify(c)); };

try {
  writeFileSync(join(dir, "openapi.yaml"), JSON.stringify(contract));
  writeFileSync(join(dir, "data.json"), JSON.stringify({ free: { id: "a 1", taken_by: null } }));
  save();
  const good = await runner(dir, "--url", `${url}/`, "--show");
  assert.equal(good.code, 0, good.err);
  assert.match(good.out, /TC-03 passed, 3 rounds[\s\S]*contract 2\.1\.0: 3 cases passed, 0 failed/);
  assert.match(good.out, /ana takeSeat → 200 \{"id":"a 1","taken_by":"ana"\}\n {4}stored \{"seat":\{"id":"a 1","taken_by":"ana"\}\}/);
  assert.equal(asked.filter((a) => a === "ben take").length, 4);

  // A case may start without the record that it creates, and a step may answer with another record than the rest.
  save((c) => {
    c.read.second = { call: "getSeat", as: "ana", path: { id: "b" } };
    c.seeds.none = { seats: [] }; c.seeds.second = { seats: [{ id: "b", taken_by: null }] };
    c.cases.push({ id: "TC-04", name: "No seat yet", seed: "none", steps: [{ call: "takeSeat", as: "ana", body: {}, status: 404, code: "UNKNOWN", stored: { seat: null } }] },
      { id: "TC-05", name: "Another seat", seed: "second", steps: [{ call: "takeSeat", as: "ana", path: { id: "b" }, body: {}, status: 200, returns: "second", stored: { seat: null } }, { call: "takeSeat", as: "ben", path: { id: "b" }, body: {}, status: 409, code: "TAKEN", returns: null }] });
  });
  const absent = await runner(dir, "--url", url);
  assert.equal(absent.code, 0, absent.err);
  save((c) => { c.read.ghost = { call: "getSeat", as: "ana", path: { id: "nowhere" } }; });
  const blind = await runner(dir, "--url", url);
  assert.equal(blind.code, 2); assert.match(blind.err, /read ghost: no case ever finds this record/);
  save();

  // Each fault is noticed, by the case and the step that can see it, and for the right reason.
  const faults = {
    "wrong status": ["TC-01", 2, /status 404 .*expected 409 TAKEN/], "undeclared status": ["TC-01", 2, /418 is not in the contract/], "wrong code": ["TC-01", 2, /code UNKNOWN is not in the contract for 409/],
    "extra field": ["TC-01", 1, /\/secret additionalProperties/], "missing field": ["TC-01", 1, /\/taken_by required/], "not JSON": ["TC-01", 1, /not readable JSON/], "wrong type": ["TC-01", 1, /not marked as JSON/],
    "hang up": ["TC-01", 1, /no answer/], redirect: ["TC-01", 1, /no answer/], "says but does not store": ["TC-01", 1, /stored is .*null/], "stores something else": ["TC-01", 1, /stored is .*"x"/],
    "side effect": ["TC-02", 2, /nothing may change, but seat\.taken_by is "x", expected "ben"/], race: ["TC-03", 1, /takeSeat 200 .* and takeSeat 200/],
  };
  for (const [name, [id, step, message]] of Object.entries(faults)) {
    fault = name;
    const { code, out } = await runner(dir, "--url", url, "--json"), result = JSON.parse(out), first = result.cases.find((c) => !c.ok);
    assert.equal(code, 1, name);
    assert.deepEqual([result.ok, first.id, first.step], [false, id, step], name);
    assert.match(first.message, message, name);
  }

  // A run that cannot start says why, sends no command and has its own exit code.
  asked = [];
  const stops = async (message, ...args) => { const { code, err } = await runner(dir, ...args); assert.equal(code, 2, String(message)); assert.match(err, message); };
  fault = "no reset"; await stops(/no \/reset\. Cases only run on a server that offers a reset/, "--url", url);
  fault = "bad seed"; await stops(/refused a seed with status 400/, "--url", url);
  fault = "";
  await stops(/Give the address of the server/);
  await stops(/No answer from http:\/\/127\.0\.0\.1:1\/reset/, "--url", "http://127.0.0.1:1");
  await stops(/has no case TC-09/, "--url", url, "--only", "TC-09");
  await stops(/Usage/, "--url");
  const mistakes = {
    'TC-01 step 1: "returns" names "chair"': (c) => { c.cases[0].steps[0].returns = "chair"; },
    'TC-01 step 1: unknown field "stauts"': (c) => { c.cases[0].steps[0].stauts = 200; }, "TC-01 step 1: the contract has no operation sitDown": (c) => { c.cases[0].steps[0].call = "sitDown"; },
    "TC-01 step 2: the contract has no 410 for takeSeat": (c) => { c.cases[0].steps[1].status = 410; }, "TC-01 step 1: unknown identity eve": (c) => { c.cases[0].steps[0].as = "eve"; },
    'TC-01 step 1: needs a "status"': (c) => { delete c.cases[0].steps[0].status; }, 'TC-01 step 1: "stored" names chair': (c) => { c.cases[0].steps[0].stored = { chair: {} }; },
    "TC-02: unknown seed none": (c) => { c.cases[1].seed = "none"; }, "TC-01: is used twice": (c) => { c.cases[1].id = "TC-01"; }, "seed free: data.json#/gone: nothing at /gone": (c) => { c.seeds.free = { $from: "data.json#/gone" }; },
    "seed free: ../data.json is outside the specification": (c) => { c.seeds.free = { $from: "../data.json#/free" }; }, 'TC-03 step 1: "together" needs 2 to 6 requests': (c) => { c.cases[2].steps[0].outcomes.pop(); },
    "read seat: no value for id in the path": (c) => { delete c.path; }, 'TC-03: "repeat" must be a whole number above 0': (c) => { c.cases[2].repeat = 0; }, 'the file: needs "reset"': (c) => { delete c.reset; },
  };
  for (const [message, change] of Object.entries(mistakes)) {
    save(change);
    const { code, out } = await runner(dir, "--url", url, "--json");
    assert.equal(code, 2, message);
    assert.ok(JSON.parse(out).error.includes(message), `${message}\n${out}`);
  }
  rmSync(join(dir, "provider-cases.json"));
  await stops(/has no provider-cases\.json/, "--url", url);
  assert.deepEqual(asked, []);
  console.log(`Provider runner: ${Object.keys(faults).length} faults of a server and ${Object.keys(mistakes).length} mistakes in a case file noticed`);
} finally { app.close(); app.closeAllConnections(); rmSync(dir, { recursive: true, force: true }); }
