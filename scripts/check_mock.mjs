// A new project writes its mock once: node scripts/check_mock.mjs
// The starter files are played in the page and over HTTP. Then a small contract with a file shows what the server hands to api().
import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "../studio/mock.mjs";
import { openPage } from "./studio_page.mjs";

const ROOT = realpathSync(fileURLToPath(new URL("..", import.meta.url))), base = realpathSync(mkdtempSync(join(tmpdir(), "karsa mock "))), root = join(base, "project");
const node = (...args) => new Promise((done) => execFile(process.execPath, args, { cwd: root }, (e, out, err) => done({ code: e ? e.code : 0, all: out + err })));
const put = (path, text) => writeFileSync(join(root, path), typeof text === "string" ? text : JSON.stringify(text));
/** Start the mock, use it by its address and stop it again. */
async function running(use) {
  const server = serve(root);
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  try { await use(`http://127.0.0.1:${server.address().port}`); } finally { server.close(); server.closeAllConnections(); }
}

try {
  assert.equal(spawnSync(process.execPath, [join(ROOT, "cli"), "init", root, "--no-upstream"]).status, 0);

  // The starter scenario reaches its end.
  const page = openPage(join(root, "blueprint/index.html")), { prototype } = page.Studio.project();
  let state; const begin = prototype.begin; prototype.begin = (s) => begin((state = s));
  page.press("sc:start"); page.settle(); prototype.act("phone", "take", "I-1"); page.settle(); page.press("ben:I-2"); prototype.act("phone", "take", "I-2"); page.settle();
  assert.ok(prototype.scenes.start.steps.every((step) => step.done(state)));
  assert.match(prototype.devices.phone.html(state), /Somebody else was first\.[^]*You have it[^]*ben has it/);

  // The same rules and records, over HTTP and against the contract.
  put("spec/provider-cases.json", { reset: "/test/reset", identities: { ana: { "X-Demo-Role": "ana" }, ben: { "X-Demo-Role": "ben" }, nobody: {} }, read: { items: { call: "listItems", as: "ana" } }, seeds: { start: { $from: "fixtures.json#/start" } }, cases: [{ id: "TC-01", name: "One item, two people", seed: "start", steps: [
    { call: "takeItem", as: "ben", path: { id: "I-1" }, status: 200, match: { taken_by: "ben" } }, { call: "takeItem", as: "ana", path: { id: "I-1" }, status: 409, code: "TAKEN" }, { call: "listItems", as: "nobody", status: 401, code: "UNAUTHENTICATED" },
  ] }] });
  await running(async (url) => { const r = await node(join(ROOT, "tools/provider/provider.mjs"), "spec", "--url", url); assert.equal(r.code, 0, r.all); });

  // What api() learns about a request.
  put("blueprint/mock.js", `const seed = () => ({ n: 1 }), api = (db, request) => (request.path === "/photo" ? { status: 200, body: "<svg/>", type: "image/svg+xml" } : request.path === "/gone" ? { status: 204 } : request.path === "/fault" ? null.x : { status: 200, body: { db, request } });`);
  await running(async (url) => {
    const send = async (path, body, headers = {}) => { const r = await fetch(url + path, { method: body === undefined ? "GET" : "POST", body, headers: { "Content-Type": "application/json", ...headers } }); return { status: r.status, type: r.headers.get("content-type"), text: await r.text() }; };
    const seen = async (...args) => JSON.parse((await send(...args)).text).request;
    assert.deepEqual(await seen("/notes?of=a%20b", '{"a":1}', { "X-Demo-Role": "ana", "Idempotency-Key": "k" }), { method: "POST", path: "/notes?of=a%20b", role: "ana", key: "k", body: { a: 1 }, size: 7 });
    assert.deepEqual(await seen("/notes", "{"), { method: "POST", path: "/notes", body: "{", size: 1 });
    assert.deepEqual(await seen("/photos", "12345", { "Content-Type": "image/jpeg" }), { method: "POST", path: "/photos", body: { type: "image/jpeg", size: 5 }, size: 5 });
    assert.deepEqual(await send("/photo"), { status: 200, type: "image/svg+xml", text: "<svg/>" });
    assert.deepEqual(await send("/gone"), { status: 204, type: null, text: "" });
    assert.equal((await send("/test/reset", "[")).status, 400); assert.equal((await send("/test/reset", '{"n":2}')).status, 204);
    assert.equal(JSON.parse((await send("/")).text).db.n, 2);
    const log = console.error; console.error = () => {}; try { assert.equal((await send("/fault")).status, 500); } finally { console.error = log; }
  });

  // What every browser gives a page is there without one, so a mock that works in the page also answers over HTTP.
  put("blueprint/mock.js", `const seed = () => ({}), api = (db, { path }) => { console.debug("asked"); return { status: 200, body: { of: new URL(path, "http://mock").searchParams.get("of"), id: crypto.randomUUID().length, text: atob(btoa("ok")) } }; };`);
  await running(async (url) => assert.deepEqual(await (await fetch(`${url}/notes?of=a%20b`)).json(), { of: "a b", id: 36, text: "ok" }));

  // The product takes its tokens from a file, and the check notices an old one.
  const build = join(ROOT, "studio/build.mjs");
  await node(build, ".", "--css", "tokens.css");
  assert.match(readFileSync(join(root, "tokens.css"), "utf8"), /:root \{\n {2}--surface-page: #FFFFFF;[^]*--radius-control: 8px;[^]*\[data-theme="dark"\] \{\n {2}--surface-page: #15181C;/);
  assert.doesNotMatch((await node(build, ".", "--check", "--css", "tokens.css")).all, /tokens\.css/);
  put("spec/tokens.json", readFileSync(join(root, "spec/tokens.json"), "utf8").replace("#FFFFFF", "#FFFFFE"));
  assert.match((await node(build, ".", "--check", "--css", "tokens.css")).all, /tokens\.css does not match tokens\.json/);
  console.log("New project: the starter mock answers alike in the page and over HTTP, files and broken bodies reach it, tokens reach a style sheet");
} finally { rmSync(base, { recursive: true, force: true }); }
