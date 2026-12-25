// Verify Kos Beres without a browser: node examples/kos-beres/check.mjs
// The project's own tests came out of the trial. This file only runs them from the repository.
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "../../studio/build.mjs";

const HERE = fileURLToPath(new URL(".", import.meta.url)), ROOT = join(HERE, "../..");
const { Studio, open } = build(HERE, { check: true });
const run = (what, command, args, cwd = HERE) => {
  const { status, stdout, stderr } = spawnSync(command, args, { cwd, encoding: "utf8" });
  if (status !== 0) open.push(`${what}\n${stdout}${stderr}`);
};
run("client", "node", ["tools/client/client.mjs", "examples/kos-beres/spec", "examples/kos-beres/web/client", "--check"], ROOT);
run("cases, limits, journeys and damaged mocks", "node", ["tests/check.mjs"]);
run("change 2", "node", ["changes/2-close-without-repair/check.mjs"]);
run("service", "python3", ["-B", "api/test_server.py"]);
run("web on the mock", "node", ["web/check/scenario.mjs"]);

const temp = mkdtempSync(join(tmpdir(), "kos-beres-"));
const service = spawn("python3", ["-B", "api/server.py", "--port", "0", "--db", join(temp, "web.db"), "--test"], { cwd: HERE, stdio: ["ignore", "pipe", "ignore"] });
try {
  const url = await new Promise((done, fail) => { service.stdout.on("data", (d) => { const m = /http:\S+/.exec(String(d)); if (m) done(m[0]); }); service.once("exit", () => fail(new Error("the service ended early"))); });
  run("web on the service", "node", ["web/check/scenario.mjs", "--api", url]);
} finally { service.kill(); rmSync(temp, { recursive: true, force: true }); }

if (open.length) { console.error("Kos Beres check failed\n- " + open.join("\n- ")); process.exit(1); }
console.log(`Kos Beres: ${Object.keys(Studio.project().boards).length} boards, the client, the shared cases on mock and service, the service's own tests and the web scenarios verified`);
