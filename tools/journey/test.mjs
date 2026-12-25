// Test the journey runner with an invented contract and servers that can misbehave: node tools/journey/test.mjs
import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const json = (schema, example) => ({ content: { "application/json": { schema, example } } });
const seat = { type: "object", additionalProperties: false, required: ["id", "taken_by", "price"], properties: { id: { type: "string" }, taken_by: { type: "string", nullable: true }, price: { type: "integer", "x-unit": "EUR_CENT" }, note: { type: "string" } } };
const free = { id: "a 1", taken_by: null, price: 1250 }, parameters = [{ name: "id", in: "path", required: true, schema: { type: "string" } }];
const refusal = (code) => ({ description: code, ...json({ type: "object", required: ["code"], properties: { code: { type: "string", enum: ["TAKEN", "UNKNOWN"] } } }, { code }) });
const contract = {
  openapi: "3.0.3", info: { title: "Seats", version: "2.1.0" }, servers: [{ url: "/v1" }],
  paths: {
    "/seats/{id}": { get: { operationId: "getSeat", parameters, responses: { 200: { description: "Seat", ...json(seat, free) }, 404: refusal("UNKNOWN") } } },
    "/seats/first": { get: { operationId: "firstSeat", responses: { 200: { description: "Seat", ...json(seat, free) } } } },
    "/seats/{id}/take": { post: { operationId: "takeSeat", parameters, requestBody: json({ type: "object" }, {}), responses: { 200: { description: "Seat", ...json(seat, free) }, 409: refusal("TAKEN") } } },
  },
};
const cases = {
  reset: "/reset", identities: { ana: {} }, path: { id: "a 1" }, read: { seat: { call: "getSeat", as: "ana" } }, seeds: { free: { seat: free } },
  cases: [{ id: "TC-01", name: "Read", seed: "free", steps: [{ call: "getSeat", as: "ana", status: 200 }] }],
};
/** A server in a file of its own, because the runner starts it. The second argument names what it does wrong. */
const SERVER = `import { createServer } from "node:http";
import { writeFileSync } from "node:fs";
const [port, fault = ""] = process.argv.slice(2);
if (fault === "broken") { console.error("no database here"); process.exit(3); }
let seat;
const app = createServer(async (request, response) => {
  let body = ""; for await (const part of request) body += part;
  const answer = (status, value) => { response.writeHead(status, { "Content-Type": "application/json" }); response.end(JSON.stringify(value)); };
  if (request.url === "/reset") { seat = JSON.parse(body).seat; return answer(200, {}); }
  const shown = () => ({ ...seat, ...(fault === "dearer" ? { price: 1300 } : fault === "note" ? { note: "window" } : fault === "wrong type" ? { price: "1250" } : {}) });
  if (!request.url.endsWith("/take")) return answer(200, shown());
  if (seat.taken_by && fault !== "twice") return answer(409, { code: "TAKEN" });
  seat = { ...seat, taken_by: JSON.parse(body).who };
  return answer(200, shown());
});
app.listen(port, "127.0.0.1", () => writeFileSync("pid-" + process.pid, ""));
`;
const MODULE = `import assert from "node:assert/strict";
const call = async ({ baseUrl, fetch }, path, who) => (await fetch(baseUrl + path, who ? { method: "POST", body: JSON.stringify({ who }), headers: { "Content-Type": "application/json" } } : {})).status;
export default [
  { id: "TC-02", name: "Take a seat twice", seed: "free", async run(c) {
    await c.step("read", () => call(c, "/seats/a%201"));
    await c.step("take", () => call(c, "/seats/a%201/take", "ana"));
    const again = await c.step("take again", () => call(c, "/seats/a%201/take", "ben"), (status) => ({ taken: status === 409 }));
    if (again === 200) await c.step("celebrate", () => call(c, "/seats/a%201"));
  } },
  { name: "The first seat", seed: "free", async run(c) { assert.equal(await call(c, "/seats/first"), 200); } },
  // more
];
`;

const dir = mkdtempSync(join(tmpdir(), "journey-")), tool = fileURLToPath(new URL("journey.mjs", import.meta.url)), node = process.execPath;
const runner = (...args) => new Promise((done) => execFile(node, [tool, dir, ...args], (error, out, err) => done({ code: error ? error.code : 0, out, err })));
const save = ({ one = "", two = "", more = "", module = MODULE, ...change } = {}) => {
  const start = (fault) => ({ start: [node, "server.mjs", "{port}", fault] });
  writeFileSync(join(dir, "client.mjs"), module.replace("// more", more));
  writeFileSync(join(dir, "journeys.json"), JSON.stringify({ journeys: "client.mjs", servers: { one: start(one), two: start(two) }, ...change }));
};
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
/** No server that the runner started is left. */
const tidy = () => { const pids = readdirSync(dir).filter((f) => f.startsWith("pid-")); for (const f of pids) { assert.ok(!alive(Number(f.slice(4))), "a server is still running"); rmSync(join(dir, f)); } return pids.length; };
const recorded = (change = {}) => ({ differences: [{ journey: "TC-02", field: "price", between: ["one", "two"], values: [1250, 1300], reason: "Another price list.", owner: "Backend", ...change }, { journey: "The first seat", field: "price", between: ["two", "one"], reason: "Another price list.", owner: "Backend" }] });

try {
  for (const [name, value] of Object.entries({ "openapi.yaml": contract, "provider-cases.json": cases })) writeFileSync(join(dir, name), JSON.stringify(value));
  writeFileSync(join(dir, "server.mjs"), SERVER);

  save();
  const good = await runner("--show");
  assert.equal(good.code, 0, good.err);
  assert.match(good.out, /two · http:\/\/127\.0\.0\.1:\d+, started for this run[^]*takeSeat \/seats\/a%201\/take \{"who":"ana"\} → 200 · price 1250 EUR_CENT[^]*take again → \{"taken":true\}[^]*→ 409 TAKEN[^]*stored seat \{"id":"a 1","taken_by":"ana"/);
  assert.match(good.out, /firstSeat \/seats\/first → 200/, "a path without variables is found before one with them");
  assert.match(good.out, /2 journeys on one and two, contract 2\.1\.0: 0 failed, 8 answers and 6 amounts checked, 0 new differences, 0 recorded/);
  assert.equal(tidy(), 2);

  // What one of the two servers does otherwise is noticed, although no journey asks for it.
  const finds = async (name, pattern, change, code = 1) => { save(change); const { code: found, out, err } = await runner(); assert.equal(found, code, `${name}\n${out}${err}`); assert.match(out + err, pattern, name); assert.equal(tidy(), 2, name); };
  await finds("another amount", /TC-02 differs · read, getSeat: body\.price is 1250 EUR_CENT on one and 1300 EUR_CENT on two/, { two: "dearer" });
  await finds("the first server is the wrong one", /body\.price is 1300 EUR_CENT on one and 1250 EUR_CENT on two/, { one: "dearer" });
  await finds("a field that only one returns", /body\.note is nothing on one and "window" on two/, { two: "note" });
  await finds("a second success", /take again, takeSeat: status is 409 on one and 200 on two[^]*what happens next is nothing on one and "celebrate" on two[^]*stored\.seat\.taken_by is "ana" on one and "ben" on two/, { two: "twice" });
  await finds("the same mistake on both", /TC-02 failed on one: getSeat: 200 .*\/price type[^]*TC-02 failed on two/, { one: "wrong type", two: "wrong type" });
  await finds("a request outside the contract", /Lost failed on one: GET \/chairs: the contract has no such request/, { more: '{ name: "Lost", seed: "free", run: (c) => call(c, "/chairs") },' });
  await finds("a journey with another expectation", /Wish failed on one: more seats[^]*Wish failed on two/, { more: '{ name: "Wish", seed: "free", run() { assert.fail("more seats"); } },' });

  // A recorded difference passes, as long as it is exactly the one that was accepted.
  await finds("recorded", /TC-02 differs as recorded in 3 places · price is 1250 on one and 1300 on two\. Another price list\. Owner: Backend[^]*0 new differences, 5 recorded/, { two: "dearer", ...recorded() }, 0);
  await finds("recorded with another value", /TC-02 differs · [^]*TC-02: the recorded difference in price is gone/, { two: "dearer", ...recorded({ values: [1250, 1400] }) });
  await finds("no longer there", /TC-02: the recorded difference in price is gone\. Remove it from journeys\.json/, recorded());

  // Another address for a server, one server alone, and one journey alone.
  const port = String(40000 + (process.pid % 20000)), own = spawn(node, ["server.mjs", port, "dearer"], { cwd: dir, stdio: "ignore" });
  try {
    save();
    while (!existsSync(join(dir, `pid-${own.pid}`))) await new Promise((done) => setTimeout(done, 20));
    rmSync(join(dir, `pid-${own.pid}`));
    const other = await runner("--server", "one", "--server", `live=http://127.0.0.1:${port}/`, "--only", "TC-02", "--json"), result = JSON.parse(other.out);
    assert.deepEqual([other.code, result.ok, Object.keys(result.servers), result.servers.live.started, result.servers.live.journeys.length, result.differences.map((d) => d.field)], [1, false, ["one", "live"], false, 1, ["body.price", "body.price", "stored.seat.price"]]);
    assert.ok(alive(own.pid), "a server that was already running keeps running");
    const alone = await runner("--server", "two");
    assert.deepEqual([alone.code, /on two, .*nothing to compare with/.test(alone.out)], [0, true]);
    tidy();
  } finally { own.kill(); }

  // A run that cannot start says why, leaves no server behind and has its own exit code.
  const stops = async (pattern, change, ...args) => { save(change); const { code, out, err } = await runner(...args); assert.equal(code, 2, `${pattern}\n${out}${err}`); assert.match(err, pattern); tidy(); };
  await stops(/two did not start, it ended with code 3\nno database here/, { two: "broken" });
  await stops(/no did not start, .*ENOENT/, { servers: { no: { start: ["no-such-program", "{port}"] } } });
  await stops(/No answer from http:\/\/127\.0\.0\.1:1\/reset/, {}, "--server", "two=http://127.0.0.1:1");
  await stops(/has no server three\. Give its address/, {}, "--server", "three");
  await stops(/Name each server once/, {}, "--server", "one", "--server", "one");
  await stops(/No journey TC-09/, {}, "--only", "TC-09");
  await stops(/Usage/, {}, "--server");
  const mistakes = [
    [/server one needs either "url" or "start"/, { servers: { one: {} } }], [/"start" of one must be a list of words, one with \{port\}/, { servers: { one: { start: ["x"] } } }], [/unknown field "server"/, { server: {} }],
    [/difference 1 needs "reason"/, recorded({ reason: " " })], [/difference 1 names TC-05, which is no journey/, recorded({ journey: "TC-05" })], [/difference 1 needs two servers/, recorded({ between: ["one"] })], [/"values" of difference 1/, recorded({ values: [1] })],
    [/TC-02 is used twice/, { more: '{ id: "TC-02", name: "x", seed: "free", run() {} },' }], [/journey 3 needs a name, a seed and run/, { more: '{ name: "x", seed: "free" },' }], [/x: unknown seed none/, { more: '{ name: "x", seed: "none", run() {} },' }], [/no list of journeys/, { module: "export default 1;" }],
  ];
  for (const [pattern, change] of mistakes) await stops(pattern, change);

  // Interrupted in the middle, it still stops what it started.
  save({ more: '{ name: "Long", seed: "free", run: () => new Promise(() => {}) },' });
  const cut = spawn(node, [tool, dir], { stdio: "ignore" }), over = new Promise((done) => cut.once("exit", done));
  while (readdirSync(dir).filter((f) => f.startsWith("pid-")).length < 2) await new Promise((done) => setTimeout(done, 20));
  cut.kill();
  assert.equal(await over, 2);
  assert.equal(tidy(), 2);
  console.log(`Journey runner: 7 faults, 3 states of a recorded difference and ${mistakes.length} mistakes in its files noticed, no server left behind`);
} finally { rmSync(dir, { recursive: true, force: true }); }
