// Open a regression page in Chrome without a window, press Start and report its result. It needs Node 22 and no package.
//   node scripts/browser_check.mjs <chrome> <page>[?query] [light|dark]
//   node scripts/browser_check.mjs google-chrome studio_regression.html?project=rantang dark
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "../tools/client/serve.mjs";

const [program, page, theme = "light"] = process.argv.slice(2), START = 30000, LIMIT = 12 * 60000;
if (!page || !["light", "dark"].includes(theme) || typeof WebSocket === "undefined") { console.error("Usage, with Node 22 or later: browser_check.mjs <chrome> <page>[?query] [light|dark]"); process.exit(2); }

const profile = mkdtempSync(join(tmpdir(), "browser-check-")), pause = (ms) => new Promise((done) => setTimeout(done, ms));
const server = serve(fileURLToPath(new URL("..", import.meta.url)), "http://127.0.0.1:9"); // the pages need no API
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const chrome = spawn(program, ["--headless", "--no-first-run", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
let said = "";
const gone = new Promise((done) => { chrome.once("error", done); chrome.once("exit", (code) => done(new Error(`Chrome ended with code ${code}\n${said.slice(-2000)}`))); });

async function run() {
  const address = await new Promise((done) => chrome.stderr.on("data", (d) => { const at = (said += d).match(/listening on (ws:\S+)\s/); if (at) done(at[1]); }));
  const socket = new WebSocket(address), waiting = new Map();
  await new Promise((done, no) => { socket.onopen = done; socket.onerror = () => no(new Error("Chrome refused the connection")); });
  socket.onmessage = ({ data }) => { const { id, result, error } = JSON.parse(data); if (id) waiting.get(id)[error ? 1 : 0](error ? new Error(error.message) : result); };
  let sent = 0, sessionId;
  const ask = (method, params = {}) => new Promise((...ways) => { waiting.set(++sent, ways); socket.send(JSON.stringify({ id: sent, method, params, sessionId })); });
  const value = async (expression) => (await ask("Runtime.evaluate", { expression, returnByValue: true })).result.value;

  console.log(`${(await ask("Browser.getVersion")).product} · ${page} · ${theme}`);
  const { targetId } = await ask("Target.createTarget", { url: "about:blank" });
  ({ sessionId } = await ask("Target.attachToTarget", { targetId, flatten: true }));
  await ask("Emulation.setDeviceMetricsOverride", { width: 1600, height: 1200, deviceScaleFactor: 1, mobile: false });
  await ask("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
  await ask("Emulation.setFocusEmulationEnabled", { enabled: true }); // like a window that stays in front
  await ask("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/scripts/${page}` });
  const wait = async (ready, limit, what) => { for (const last = Date.now() + limit; !(await value(ready));) { if (Date.now() > last) throw new Error(`${what}\n${await value("document.body.innerText")}`); await pause(250); } };
  await wait(`document.readyState === "complete" && !!document.getElementById("go")`, START, "The page did not open");
  await value(`document.getElementById("go").click()`);
  await wait(`/^(PASSED|FAILED)/.test(document.title)`, LIMIT, "The page did not finish");
  console.log(await value(`document.getElementById("out").textContent`));
  if (!/^PASSED/.test(await value("document.title"))) process.exitCode = 1;
}

try { await Promise.race([run(), gone.then((e) => { throw e; })]); }
catch (e) { console.error(e.message); process.exitCode = 2; }
finally {
  // Asked politely, Chrome ends its helpers too, which still write to the profile.
  chrome.kill(); setTimeout(() => chrome.kill("SIGKILL"), 5000).unref(); await gone;
  server.closeAllConnections(); server.close();
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (e) { console.error(`${profile} stays: ${e.message}`); }
}
process.exit();
