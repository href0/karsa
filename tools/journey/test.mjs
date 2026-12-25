// Test the journey runner with an invented contract and servers that can misbehave: node tools/journey/test.mjs
import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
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
import { existsSync, renameSync, writeFileSync } from "node:fs";
const [port, fault = ""] = process.argv.slice(2);
if (fault === "broken") { console.error("no database here"); process.exit(3); }
if (fault === "port taken" || (fault === "port taken once" && !existsSync("tried"))) { writeFileSync("tried", ""); throw new Error("listen EADDRINUSE: address already in use"); }
let seat;
const app = createServer(async (request, response) => {
  let body = ""; for await (const part of request) body += part;
  const answer = (status, value) => { response.writeHead(status, { "Content-Type": "application/json" }); response.end(JSON.stringify(value)); };
  if (request.url === "/reset") { seat = JSON.parse(body).seat; answer(200, {}); if (fault === "leaves") setTimeout(() => { renameSync("pid-" + process.pid, "tidy-" + process.pid); process.exit(4); }, 30); return; }
  const shown = () => ({ ...seat, ...(fault === "dearer" ? { price: 1300 } : fault === "note" ? { note: "window" } : fault === "wrong type" ? { price: "1250" } : {}) });
  if (!request.url.endsWith("/take")) return answer(200, shown());
  if (seat.taken_by && fault !== "twice") return answer(409, { code: "TAKEN" });
  seat = { ...seat, taken_by: JSON.parse(body).who };
  return answer(200, shown());
});
app.listen(port, "127.0.0.1", () => { writeFileSync("port-" + process.pid, String(app.address().port)); writeFileSync("pid-" + process.pid, ""); });
// It needs a moment to tidy up, and the mark shows that it got the time.
process.on("SIGTERM", () => setTimeout(() => { renameSync("pid-" + process.pid, "tidy-" + process.pid); process.exit(0); }, 60));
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

const base = mkdtempSync(join(tmpdir(), "journey-")), tool = fileURLToPath(new URL("journey.mjs", import.meta.url)), node = process.execPath;
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
let made = 0;
/** A project in a folder of its own, so that several can be tried at the same time. */
function project({ one = "", two = "", more = "", module = MODULE, ...change } = {}) {
  const dir = join(base, String(++made)), start = (fault) => ({ start: [node, "server.mjs", "{port}", fault] }), marks = (word) => readdirSync(dir).filter((f) => f.startsWith(word));
  mkdirSync(dir);
  const files = { "openapi.yaml": contract, "provider-cases.json": cases, "journeys.json": { journeys: "client.mjs", servers: { one: start(one), two: start(two) }, ...change }, "server.mjs": SERVER, "client.mjs": module.replace("// more", more) };
  for (const [name, value] of Object.entries(files)) writeFileSync(join(dir, name), typeof value === "string" ? value : JSON.stringify(value));
  return {
    dir, marks,
    run: (...args) => new Promise((done) => execFile(node, [tool, dir, ...args], (error, out, err) => done({ code: error ? error.code : 0, out, err }))),
    /** Every server that the runner started had the time to tidy up, and none is left. Returns how many there were. */
    tidy(name = "") {
      const done = marks("tidy-");
      assert.deepEqual(marks("pid-"), [], `${name}: a server is still running or was cut off`);
      for (const f of done) { assert.ok(!alive(Number(f.slice(5))), `${name}: a server is still running`); rmSync(join(dir, f)); }
      return done.length;
    },
  };
}
const until = async (what, reached) => { for (const last = Date.now() + 10000; !reached();) { assert.ok(Date.now() < last, what); await new Promise((done) => setTimeout(done, 20)); } };
const recorded = (change = {}) => ({ differences: [{ journey: "TC-02", field: "price", between: ["one", "two"], values: [1250, 1300], reason: "Another price list.", owner: "Backend", ...change }, { journey: "The first seat", field: "price", between: ["two", "one"], reason: "Another price list.", owner: "Backend" }] });

const tests = [], check = (test) => tests.push(test);

check(async () => {
  const p = project(), good = await p.run("--show");
  assert.equal(good.code, 0, good.err);
  assert.match(good.out, /two · http:\/\/127\.0\.0\.1:\d+, started for this run[^]*takeSeat \/seats\/a%201\/take \{"who":"ana"\} → 200 · price 1250 EUR_CENT[^]*take again → \{"taken":true\}[^]*→ 409 TAKEN[^]*stored seat \{"id":"a 1","taken_by":"ana"/);
  assert.match(good.out, /firstSeat \/seats\/first → 200/, "a path without variables is found before one with them");
  assert.match(good.out, /2 journeys on one and two, contract 2\.1\.0: 0 failed, 8 answers and 6 amounts checked, 0 new differences, 0 recorded/);
  assert.equal(p.tidy(), 2);
});

// What one of the two servers does otherwise is noticed, although no journey asks for it.
const finds = (name, pattern, change, code = 1) => check(async () => {
  const p = project(change), { code: found, out, err } = await p.run();
  assert.equal(found, code, `${name}\n${out}${err}`);
  assert.match(out + err, pattern, name);
  assert.equal(p.tidy(name), 2, name);
});
finds("another amount", /TC-02 differs · read, getSeat: body\.price is 1250 EUR_CENT on one and 1300 EUR_CENT on two/, { two: "dearer" });
finds("the first server is the wrong one", /body\.price is 1300 EUR_CENT on one and 1250 EUR_CENT on two/, { one: "dearer" });
finds("a field that only one returns", /body\.note is nothing on one and "window" on two/, { two: "note" });
finds("a second success", /take again, takeSeat: status is 409 on one and 200 on two[^]*what happens next is nothing on one and "celebrate" on two[^]*stored\.seat\.taken_by is "ana" on one and "ben" on two/, { two: "twice" });
finds("the same mistake on both", /TC-02 failed on one: getSeat: 200 .*\/price type[^]*TC-02 failed on two/, { one: "wrong type", two: "wrong type" });
finds("a request outside the contract", /Lost failed on one: GET \/chairs: the contract has no such request/, { more: '{ name: "Lost", seed: "free", run: (c) => call(c, "/chairs") },' });
finds("a journey with another expectation", /Wish failed on one: more seats[^]*Wish failed on two/, { more: '{ name: "Wish", seed: "free", run() { assert.fail("more seats"); } },' });

// A recorded difference passes, as long as it is exactly the one that was accepted.
finds("recorded", /TC-02 differs as recorded in 3 places · price is 1250 on one and 1300 on two\. Another price list\. Owner: Backend[^]*0 new differences, 5 recorded/, { two: "dearer", ...recorded() }, 0);
finds("recorded with another value", /TC-02 differs · [^]*TC-02: the recorded difference in price is gone/, { two: "dearer", ...recorded({ values: [1250, 1400] }) });
finds("no longer there", /TC-02: the recorded difference in price is gone\. Remove it from journeys\.json/, recorded());

// Another address for a server, one server alone, and one journey alone.
check(async () => {
  const p = project(), own = spawn(node, ["server.mjs", "0", "dearer"], { cwd: p.dir, stdio: "ignore" }), mark = join(p.dir, `pid-${own.pid}`);
  try {
    await until("the server did not start", () => existsSync(mark));
    rmSync(mark);
    const port = readFileSync(join(p.dir, `port-${own.pid}`), "utf8");
    const other = await p.run("--server", "one", "--server", `live=http://127.0.0.1:${port}/`, "--only", "Take a seat twice", "--json"), result = JSON.parse(other.out);
    assert.deepEqual([other.code, result.ok, Object.keys(result.servers), result.servers.live.started, result.servers.live.journeys.length, result.differences.map((d) => d.field)], [1, false, ["one", "live"], false, 1, ["body.price", "body.price", "stored.seat.price"]]);
    assert.ok(alive(own.pid), "a server that was already running keeps running");
    const alone = await p.run("--server", "two");
    assert.deepEqual([alone.code, /on two, .*nothing to compare with/.test(alone.out)], [0, true]);
    assert.equal(p.tidy(), 2);
    const twice = await p.run("--server", `a=http://localhost:${port}`, "--server", `b=http://127.0.0.1:${port}/`);
    assert.deepEqual([twice.code, /same address/.test(twice.err)], [2, true]);
  } finally { own.kill("SIGKILL"); }
});

// A run that cannot start says why, leaves no server behind and has its own exit code.
const stops = (pattern, change, ...args) => check(async () => {
  const p = project(change), { code, out, err } = await p.run(...args);
  assert.equal(code, 2, `${pattern}\n${out}${err}`);
  assert.match(err, pattern);
  p.tidy(String(pattern));
});
check(async () => {
  const p = project({ two: "port taken once" });
  assert.equal((await p.run()).code, 0, "a port that was taken in between is replaced by another");
  assert.equal(p.tidy("port taken once"), 2);
});
stops(/two did not start, it ended with code 1\n[^]*EADDRINUSE/, { two: "port taken" });
stops(/two did not start, it ended with code 3\nno database here/, { two: "broken" });
stops(/no did not start, it ended with code 1\n.*ENOENT/, { servers: { no: { start: ["no-such-program", "{port}"] } } });
stops(/one stopped during the run, it ended with code 4/, { one: "leaves" });
stops(/No answer from http:\/\/127\.0\.0\.1:1\/reset/, {}, "--server", "two=http://127.0.0.1:1");
stops(/has no server three\. Give its address/, {}, "--server", "three");
stops(/Name each server once/, {}, "--server", "one", "--server", "one");
stops(/No journey TC-09/, {}, "--only", "TC-09");
stops(/Usage/, {}, "--server");
const mistakes = [
  [/server one needs either "url" or "start"/, { servers: { one: {} } }], [/"start" of one must be a list of words, one with \{port\}/, { servers: { one: { start: ["x"] } } }], [/unknown field "server"/, { server: {} }],
  [/difference 1 needs "reason"/, recorded({ reason: " " })], [/difference 1 names TC-05, which is no journey/, recorded({ journey: "TC-05" })], [/difference 1 needs two servers/, recorded({ between: ["one"] })], [/"values" of difference 1/, recorded({ values: [1] })],
  [/TC-02 is used twice/, { more: '{ id: "TC-02", name: "x", seed: "free", run() {} },' }], [/journey 3 needs a name, a seed and run/, { more: '{ name: "x", seed: "free" },' }], [/x: unknown seed none/, { more: '{ name: "x", seed: "none", run() {} },' }], [/no list of journeys/, { module: "export default 1;" }],
];
for (const [pattern, change] of mistakes) stops(pattern, change);

// A failure that no step waits for ends the run like any other mistake.
const pause = "await new Promise((done) => setTimeout(done, 5000));";
for (const slip of [`Promise.reject(new Error("nobody waits")); ${pause}`, `setTimeout(() => { throw new Error("nobody waits"); }, 1); ${pause}`]) check(async () => {
  const p = project({ more: `{ name: "Slip", seed: "free", async run() { ${slip} } },` }), { code, out } = await p.run("--json");
  assert.equal(code, 2, slip);
  assert.match(JSON.parse(out).error, /forgotten await: nobody waits/);
  assert.equal(p.tidy(slip), 2, slip);
});

// However the runner ends, what it started ends too. A closed terminal sends SIGHUP to its whole group, and nobody can answer a SIGKILL.
const ways = process.platform === "win32" ? [] : [["SIGINT"], ["SIGTERM"], ["SIGHUP"], ["SIGINT", "group"], ["SIGHUP", "group"], ["SIGKILL"]];
for (const [signal, group] of ways) check(async () => {
  const p = project({ more: '{ name: "Long", seed: "free", run: () => new Promise(() => {}) },' }), name = [signal, group].join(" ");
  const cut = spawn(node, [tool, p.dir], { stdio: "ignore", detached: true }), over = new Promise((done) => cut.once("exit", done));
  await until(`${name}: the servers did not start`, () => p.marks("pid-").length === 2);
  process.kill(group ? -cut.pid : cut.pid, signal);
  const code = await over;
  if (signal === "SIGKILL") await until(`${name}: a server is still running`, () => p.marks("tidy-").length === 2 && p.marks("tidy-").every((f) => !alive(Number(f.slice(5)))));
  else assert.equal(code, 2, name);
  assert.equal(p.tidy(name), 2, name);
});
// A shell around the server is no hiding place.
if (ways.length) check(async () => {
  const p = project({ servers: { one: { start: ["sh", "-c", `"${node}" server.mjs {port}; true`] } } });
  assert.equal((await p.run()).code, 0);
  assert.equal(p.tidy("shell"), 1);
});

try {
  // Four at a time. The first failure ends the test after those that are under way.
  const next = tests.values(), work = async () => { for (const test of next) await test(); };
  const failed = (await Promise.allSettled([1, 2, 3, 4].map(work))).find((r) => r.status === "rejected");
  if (failed) throw failed.reason;
  console.log(`Journey runner: 7 faults, 3 states of a recorded difference and ${mistakes.length} mistakes in its files noticed, no server left behind after ${ways.length} ways to interrupt it`);
} finally { rmSync(base, { recursive: true, force: true }); }
