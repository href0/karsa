// What contract 0.2.0 breaks, repeated: node examples/kos-beres/changes/2-close-without-repair/check.mjs
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = fileURLToPath(new URL(".", import.meta.url)), SPEC = join(HERE, "../../spec"), TOOLS = join(HERE, "../../../../tools"), OLD = join(HERE, "openapi.0.1.0.yaml"), NEW = join(SPEC, "openapi.accepted.yaml");
const temp = mkdtempSync(join(tmpdir(), "kos-change-")), run = (tool, ...args) => { const r = spawnSync("node", [join(TOOLS, tool), ...args], { encoding: "utf8" }); return { code: r.status, out: r.stdout + r.stderr, breaking: r.stdout.split("\n").filter((l) => l.startsWith("breaking")) }; };
const mock = spawn("python3", ["-B", join(SPEC, "mock.py"), "--port", "0"], { stdio: ["ignore", "pipe", "ignore"] });
try {
  // The version accepted before is still a valid contract, and the new one breaks it in the ways that the report lists.
  copyFileSync(OLD, join(temp, "openapi.yaml"));
  assert.equal(run("contract/contract.mjs", "check", temp).code, 0);
  const forward = run("contract/contract.mjs", "compare", OLD, NEW), back = run("contract/contract.mjs", "compare", NEW, OLD);
  assert.equal(forward.code, 0, forward.out);
  assert.equal(forward.breaking.length, 9); assert.ok(forward.breaking.every((l) => /enum · .*\/work: "DECLINED" can now be returned$/.test(l)));
  assert.equal(back.breaking.filter((l) => /\/decline_reason: field removed$/.test(l)).length, 9); assert.equal(back.breaking.length, 10);

  // Clients of both versions on answers of both versions.
  const old = join(temp, "old"); assert.equal(run("client/client.mjs", OLD, old).code, 0);
  const url = await new Promise((done, fail) => { mock.stdout.on("data", (d) => { const m = /http:\S+/.exec(String(d)); if (m) done(m[0]); }); mock.once("exit", () => fail(new Error("the mock ended early"))); });
  const { now, reports } = JSON.parse(readFileSync(join(SPEC, "fixtures.json"), "utf8"));
  const seed = async (...names) => assert.equal((await fetch(`${url}/test/reset`, { method: "POST", body: JSON.stringify({ now, reports: names.map((n) => reports[n]) }) })).status, 204);
  const as010 = async (...args) => { const answer = await fetch(...args), body = await answer.json(); for (const r of body.reports) delete r.decline_reason; return new Response(JSON.stringify(body), { status: answer.status, headers: { "Content-Type": "application/json" } }); };
  const list = async (folder, options = {}) => { const { createClient } = await import(pathToFileURL(join(folder, "api.js"))); return (await createClient({ baseUrl: url, headers: () => ({ "X-Demo-User": "sari" }), ...options }).listReports()).kind; };
  const fresh = join(SPEC, "../web/client");
  await seed("rejected", "other");
  assert.deepEqual([await list(old), await list(fresh), await list(fresh, { fetch: as010 })], ["ok", "ok", "unknown"]);
  await seed("declined", "other");
  assert.deepEqual([await list(old), await list(fresh)], ["unknown", "ok"]);
} finally { mock.kill(); rmSync(temp, { recursive: true, force: true }); }
console.log("Kos Beres 0.1.0 → 0.2.0: 9 breaking changes for old clients, 10 for old servers, and one closed report hides the whole list from an old client");
