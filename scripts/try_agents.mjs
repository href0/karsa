// Run the installed Claude Code or Codex CLI on a throwaway project and look at what it sends to its model.
//   node scripts/try_agents.mjs claude=claude codex=codex
// The model is replaced by a small server on this computer that answers from a script. So no sign-in, no cost and no
// network are needed, and personal settings are not read. This shows what a client finds, loads, removes and lets a
// session read and write. It says nothing about how well a real model follows a skill. See docs/AGENT_SUPPORT.md.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as zlib from "node:zlib";
import { removalCommands } from "./test_removal.mjs";

const ROOT = realpathSync(fileURLToPath(new URL("..", import.meta.url)));
const SKILLS = readdirSync(join(ROOT, "skills"), { withFileTypes: true }).filter((e) => e.isDirectory() && e.name.startsWith("karsa-")).map((e) => e.name).sort();
const NOTE = "Ask the owner how long a room may be held", BRIEF = "Scope a booking tool for two rooms";

/** The two clients. `calls` counts tool results in a request, which tells the next step of the script. `act` turns a step into the client's own file tool. */
const CLIENTS = {
  claude: {
    prefix: "/", folder: ".claude/skills",
    args: (prompt) => ["-p", prompt, "--output-format", "stream-json", "--verbose", "--permission-mode", "acceptEdits"],
    env: (home, url) => ({ HOME: home, ANTHROPIC_BASE_URL: url, ANTHROPIC_API_KEY: "local", CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1" }),
    main: (path, body) => path.startsWith("/v1/messages") && body.tools?.some((t) => t.name === "Read"),
    calls: (body) => body.messages.flatMap((m) => (Array.isArray(m.content) ? m.content : [])).filter((c) => c.type === "tool_result").length,
    listed: (text) => [...text.matchAll(/^- (karsa-[a-z-]+): .+/gm)].map((m) => m[1]),
    act: (step, cwd) => (step.read ? ["Read", { file_path: join(cwd, step.read) }] : ["Write", { file_path: join(cwd, step.write), content: step.text }]),
    answer(send, step, cwd) {
      const [name, input] = step ? this.act(step, cwd) : [], block = step ? { type: "tool_use", id: `toolu_${process.hrtime.bigint()}`, name, input: {} } : { type: "text", text: "" };
      send("message_start", { message: { id: "m", type: "message", role: "assistant", model: "local", content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } });
      send("content_block_start", { index: 0, content_block: block });
      send("content_block_delta", { index: 0, delta: step ? { type: "input_json_delta", partial_json: JSON.stringify(input) } : { type: "text_delta", text: "Done." } });
      send("content_block_stop", { index: 0 });
      send("message_delta", { delta: { stop_reason: step ? "tool_use" : "end_turn", stop_sequence: null }, usage: { output_tokens: 1 } });
      send("message_stop", {});
    },
  },
  codex: {
    prefix: "$", folder: ".agents/skills",
    args: (prompt, url) => ["exec", "--json", "--skip-git-repo-check", "--sandbox", "workspace-write", "-c", 'model_provider="local"', "-c", `model_providers.local={name="local",base_url="${url}/v1",env_key="LOCAL_KEY",wire_api="responses"}`, prompt],
    env: (home) => ({ HOME: home, CODEX_HOME: home, LOCAL_KEY: "local" }),
    main: (path, body) => path.startsWith("/v1/responses") && Array.isArray(body.input),
    calls: (body) => body.input.filter((i) => i.type === "custom_tool_call_output").length,
    listed: (text) => [...text.matchAll(/^- (karsa-[a-z-]+): .+/gm)].map((m) => m[1]),
    act: (step) => (step.read ? `text((await tools.exec_command({ cmd: ${JSON.stringify(`cat ${step.read}`)} })).output)` : `text(await tools.apply_patch(${JSON.stringify(`*** Begin Patch\n*** Delete File: ${step.write}\n*** End Patch\n`)})); text(await tools.apply_patch(${JSON.stringify(`*** Begin Patch\n*** Add File: ${step.write}\n${step.text.replace(/^/gm, "+")}\n*** End Patch\n`)}))`),
    answer(send, step) {
      const item = step ? { type: "custom_tool_call", id: "c", call_id: `call_${process.hrtime.bigint()}`, name: "exec", namespace: "functions", input: this.act(step) } : { type: "message", id: "i", role: "assistant", status: "completed", content: [{ type: "output_text", text: "Done.", annotations: [] }] };
      send("response.created", { response: { id: "r" } });
      send("response.output_item.done", { output_index: 0, item });
      send("response.completed", { response: { id: "r", usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 } } });
    },
  },
};

/** Every string in a request, so a text is found wherever the client puts it. */
const strings = (value) => (typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(strings) : []);

/** One new session. Returns the texts of the first and the last request to the model. */
async function session(client, command, cwd, prompt, steps = []) {
  const requests = [], home = mkdtempSync(join(base, "home-"));
  const server = createServer((request, response) => {
    const parts = [];
    request.on("data", (d) => parts.push(d)).on("end", () => {
      const raw = Buffer.concat(parts), unpack = { gzip: zlib.gunzipSync, zstd: zlib.zstdDecompressSync }[request.headers["content-encoding"]];
      let body = {}; try { body = JSON.parse(unpack ? unpack(raw) : raw); } catch { /* not a model request */ }
      if (request.method !== "POST" || !client.main(request.url, body)) { response.writeHead(request.method === "HEAD" ? 200 : 404).end(); return; }
      requests.push(strings(body).join("\n"));
      response.writeHead(200, { "content-type": "text/event-stream" });
      client.answer((type, data) => response.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`), steps[client.calls(body)], cwd);
      response.end();
    });
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const url = `http://127.0.0.1:${server.address().port}`;
  const child = spawn(command, client.args(prompt, url), { cwd, env: { PATH: process.env.PATH, ...client.env(home, url) }, stdio: ["ignore", "pipe", "pipe"], timeout: 120000 });
  let out = ""; child.stdout.on("data", (d) => (out += d)); child.stderr.on("data", (d) => (out += d));
  const code = await new Promise((done) => child.on("close", done));
  server.closeAllConnections(); server.close();
  assert.ok(code === 0 && requests.length === steps.length + 1, `${command} ended with code ${code} after ${requests.length} requests\n${out.slice(-3000)}`);
  return { first: requests[0], last: requests.at(-1) };
}

const git = (cwd, ...args) => { const r = spawnSync("git", ["-c", "user.name=Trial", "-c", "user.email=trial@example.invalid", ...args], { cwd, encoding: "utf8" }); assert.equal(r.status, 0, r.stderr); return r.stdout; };
const put = (root, path, text) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); };

/** A new project with Karsa and with one skill of its own, committed. */
function fixture() {
  const root = join(mkdtempSync(join(base, "project-")), "rooms");
  for (const { folder } of Object.values(CLIENTS)) put(root, `${folder}/own-skill/SKILL.md`, "---\nname: own-skill\ndescription: A skill of the project.\n---\n\nOwn steps.\n");
  const init = spawnSync(process.execPath, [join(ROOT, "cli"), "init", root], { encoding: "utf8" });
  assert.equal(init.status, 0, init.stderr);
  git(root, "init", "-q"); git(root, "add", "-A"); git(root, "commit", "-qm", "Set up");
  return root;
}

async function trial(name, command) {
  const client = CLIENTS[name], open = (cwd, prompt, steps) => session(client, command, cwd, prompt, steps), started = Date.now();
  const version = spawnSync(command, ["--version"], { encoding: "utf8" }).stdout?.trim();
  assert.ok(version, `${command} does not start`);
  console.log(`\n${name} · ${version} · ${process.platform} · ${SKILLS.length} skills expected`);
  const seen = async (label, work) => { const detail = await work(); console.log(`  ok  ${label}${detail ? ` · ${detail}` : ""}`); };
  const root = fixture(), pointer = (skill) => `Read \`karsa/skills/${skill}/SKILL.md\` from the root of this project`;

  await seen("finds every skill from the project folder", async () => {
    const { first } = await open(root, "Hello");
    assert.deepEqual(client.listed(first).sort(), SKILLS); assert.match(first, /^- own-skill: /m); assert.match(first, /toolkit guide\]\(karsa\/README\.md\)/);
    return `${first.includes("Start here to scope a product idea") ? "names and descriptions" : "names only, no descriptions"}, AGENTS.md is loaded too`;
  });
  await seen("finds them from a subfolder of a Git repository", async () => { assert.deepEqual(client.listed((await open(join(root, "spec"), "Hello")).first).sort(), SKILLS); });
  await seen("a subfolder without Git", async () => { rmSync(join(root, "..", "plain"), { recursive: true, force: true }); const plain = join(root, "..", "plain"); spawnSync(process.execPath, [join(ROOT, "cli"), "init", plain]); return `${client.listed((await open(join(plain, "spec"), "Hello")).first).length} skills found`; });
  await seen(`loads each skill by name, such as ${client.prefix}karsa-oracle`, async () => {
    for (const skill of SKILLS) { const { first } = await open(root, `${client.prefix}${skill} ${BRIEF}`); for (const other of SKILLS) assert.equal(first.includes(pointer(other)), other === skill, `${skill}: ${other}`); }
  });

  const steps = (skill, ...files) => [{ read: `karsa/skills/${skill}/SKILL.md` }, ...files], text = (path) => readFileSync(join(root, path), "utf8");
  await seen("discovery to handoff in two sessions, with scripted model answers", async () => {
    const one = await open(root, `${client.prefix}karsa-oracle ${BRIEF}`, steps("karsa-oracle", { read: "karsa/skills/karsa-discovery/SKILL.md" }, { read: "spec/PRD.md" }, { write: "spec/PRD.md", text: `# Rooms\n\n${BRIEF}` }, { read: "spec/HANDOFF.md" }, { write: "spec/HANDOFF.md", text: `# Handoff\n\n- Next action: ${NOTE}` }));
    for (const part of ["# Oracle · Product decisions", "# discovery", "| Lane | Inputs |"]) assert.ok(one.last.includes(part), `the first session did not receive ${part}`);
    assert.ok(text("spec/PRD.md").includes(BRIEF) && text("spec/HANDOFF.md").includes(NOTE), "a file was not written");
    const two = await open(root, `${client.prefix}karsa-handoff Resume`, steps("karsa-handoff", { read: "spec/HANDOFF.md" }));
    assert.ok(!two.first.includes(NOTE) && two.last.includes(NOTE) && two.last.includes("# handoff"), "the second session did not receive the note");
    assert.deepEqual(git(root, "status", "--porcelain").trim().split(/\n ?/).sort(), ["M spec/HANDOFF.md", "M spec/PRD.md"]);
    return "both files written, the next session reads the note";
  });

  for (const [how, removal] of [["the command line", [process.execPath, join(ROOT, "cli"), "remove", root]], ["the shell lines", ["sh", "-c", removalCommands()]]]) await seen(`nothing of Karsa is left after the removal with ${how}`, async () => {
    assert.equal(spawnSync(process.execPath, [join(ROOT, "cli"), "init", root]).status, 0);
    const before = ["spec/PRD.md", "blueprint/index.html", `${client.folder}/own-skill/SKILL.md`].map(text);
    assert.equal(spawnSync(removal[0], removal.slice(1), { cwd: root }).status, 0);
    const { first } = await open(root, "Hello"), named = await open(root, `${client.prefix}karsa-oracle ${BRIEF}`).catch((e) => ({ first: e.message }));
    assert.deepEqual(client.listed(first), []); assert.match(first, /^- own-skill: /m); assert.ok(!named.first.includes(pointer("karsa-oracle")));
    assert.deepEqual(["spec/PRD.md", "blueprint/index.html", `${client.folder}/own-skill/SKILL.md`].map(text), before);
    return "own skill and own files are unchanged";
  });

  await seen("finds and loads the skills in a clone of Karsa itself", async () => {
    const clone = join(mkdtempSync(join(base, "clone-")), "karsa"); git(base, "clone", "-q", "--no-hardlinks", ROOT, clone);
    const { first } = await open(clone, `${client.prefix}karsa-oracle ${BRIEF}`);
    assert.deepEqual(client.listed(first).sort(), SKILLS); assert.ok(first.includes("# Oracle · Product decisions") && first.includes("# Working in Karsa"));
    return first.includes("# Review rules") || first.includes(readFileSync(join(ROOT, "rules/README.md"), "utf8").trim()) ? "review rules are loaded too" : "review rules are reached through AGENTS.md";
  });
  console.log(`  ${Math.round((Date.now() - started) / 1000)} s`);
}

const chosen = process.argv.slice(2).map((a) => a.split(/=(.*)/s).slice(0, 2));
if (!chosen.length || chosen.some(([name, command]) => !Object.hasOwn(CLIENTS, name) || !command)) { console.error("Usage: node scripts/try_agents.mjs claude=<command> codex=<command>"); process.exit(2); }
// Codex refuses to put helpers below the temporary folder, so the throwaway folders live in the home folder.
const base = mkdtempSync(join(homedir(), ".karsa-trial-"));
try { for (const [name, command] of chosen) await trial(name, command); } catch (e) { console.error(`  failed: ${e.message}`); process.exitCode = 1; } finally { if (existsSync(base)) rmSync(base, { recursive: true, force: true }); }
