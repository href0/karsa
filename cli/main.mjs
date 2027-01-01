// Set up the toolkit in a project: node <checkout>/cli init <project>, or take it out again. See docs/CLI.md.
// Exit code 0: in order. 1: conflict or damaged setup. 2: could not run or finish. 3: the specification has open points. 4: nothing open, but a check could not run.
import { spawnSync } from "node:child_process";
import { existsSync, lstatSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { asDelivered, codeFiles, decisions, design, fixtures, handoff, inspect, mentions, plan, planRemoval, prompts, readManifest, remove, target, textOf, write } from "./project.mjs";
import { HOME, IS_COPY, ROOT, Stop, VERSION, collect } from "./source.mjs";
import { plain as words } from "./text.mjs";

const say = (text) => console.log(text), warn = (text) => console.error(text);

// Execute the trusted checkout adapter, not potentially edited project code.
function upstream(root, action, dry = false) {
  const result = spawnSync("python3", ["-B", join(ROOT, "scripts/uipro.py"), action, "--project", root, ...(dry ? ["--dry-run"] : [])], { encoding: "utf8" });
  if (result.stdout) say(result.stdout.trimEnd());
  if (result.stderr) warn(result.stderr.trimEnd());
  if (result.error) warn(result.error.message);
  return { ok: result.status === 0, output: result.stdout || "" };
}

function hasUpstream(root) {
  return [join(HOME, "skills/ui-ux-pro-max"), ".agents/skills/ui-ux-pro-max", ".claude/skills/ui-ux-pro-max"].some(path => { try { lstatSync(join(root, path)); return true; } catch (e) { if (["ENOENT", "ENOTDIR"].includes(e.code)) return false; throw e; } });
}

function init(path, dry, noUpstream, small) {
  // The copy inside a project makes only that project small, and only while every file of the toolkit is as the manifest records it.
  if (IS_COPY) {
    const root = target(path, true);
    if (root !== dirname(ROOT) || !small) throw new Stop("copy", "init");
    const { problems } = inspect(root);
    for (const p of problems) warn(words.step("problem", p.path, words.why[p.why]));
    if (problems.length) { warn(words.repairCopy(problems.length)); return 1; }
  }
  // A small setup stays small when init runs again. Its other starter files are copied by hand when they are needed.
  const root = target(path, IS_COPY), profile = small || readManifest(root)?.profile === "small" ? "small" : "full", source = collect(profile), steps = plan(root, source), of = (action) => steps.filter((s) => s.action === action);
  const conflicts = of("conflict"), changes = [...of("create"), ...of("update")];
  say(words.heading(root, dry));
  if (!source.changes) say(words.noHistory);
  else if (source.changes.length) say(words.uncommitted(source.changes.map((f) => (/\p{Cc}/u.test(f) ? JSON.stringify(f) : f))));
  for (const { action, path, why } of steps) if (action !== "same" && action !== "conflict") say(words.step(action, path, words.why[why]));
  if (of("same").length) say(words.same(of("same").length));
  if (of("leftover").length) say(words.leftover);
  for (const { action, path, why } of conflicts) warn(words.step(action, path, words.why[why]));
  if (conflicts.length) { warn(words.conflicts(conflicts.length)); return 1; }
  if (profile === "small") say(words.small);
  const gone = of("delete").length, kept = steps.filter((s) => ["notSmall", "linked"].includes(s.why)).length;
  if (gone || kept) say(words.shrink(gone, kept, dry));
  if (dry) { say(words.dryDone(changes.length)); if (!source.copy) say(words.upstreamPlan(noUpstream)); return 0; }
  say(words.done(write(root, steps)));
  if (source.copy) return 0; // a shrink changes nothing upstream

  const first = of("create").some((s) => s.path === "blueprint/index.html");
  if (first) say(words.next(of("create").some((s) => s.path === "blueprint/data.js")));
  else if (profile === "small" && of("create").some((s) => s.path === "spec/PRD.md")) say(words.nextSmall);
  const guide = steps.find((s) => s.path === "AGENTS.md"), entry = steps.find((s) => s.path === "CLAUDE.md"), named = (file, text) => textOf(root, file).includes(text);
  if (guide.why === "yours" && !named("AGENTS.md", `${HOME}/README.md`)) say(words.hint("AGENTS.md", words.hintLine));
  if (entry.why === "yours" && !["AGENTS.md", `${HOME}/README.md`].some((x) => named("CLAUDE.md", x)) && textOf(root, "CLAUDE.md") !== textOf(root, "AGENTS.md")) say(words.hint("CLAUDE.md", "@AGENTS.md"));
  if (noUpstream) { say(words.upstreamOptOut); return 0; }
  if (!upstream(root, "install").ok) { warn(words.upstreamIncomplete); return 2; }
  return 0;
}

function removal(path, dry) {
  const root = target(path);
  planRemoval(root); // validate the core manifest before taking anything away
  const result = hasUpstream(root) ? upstream(root, "remove", dry) : { ok: true, output: "" };
  if (!result.ok) return 2;
  // The upstream adapter has already planned its own removal. In the dry run,
  // do not also describe its validated payload as a leftover core directory.
  const omit = dry && result.output.split(/\r?\n/).includes("Would remove " + join(root, HOME, "skills/ui-ux-pro-max"));
  const steps = planRemoval(root, omit ? new Set([HOME + "/skills/ui-ux-pro-max"]) : undefined), of = (action) => steps.filter((s) => s.action === action);
  say(words.heading(root, dry, true));
  for (const { action, path: at, why } of steps) say(words.step(action, at, words.why[why]));
  if (of("keep").some((s) => s.why === "extra" || s.why === "edited")) say(words.kept);
  say(words.stay);
  if (existsSync(join(root, "blueprint/index.html"))) say(words.canvasStops);
  const lines = mentions(root);
  if (lines.length) say(words.mentions(lines));
  if (dry) say(words.dryRemoved(of("delete").length));
  else say(words.removed(remove(root, steps)));
  return 0;
}

function check(path, full) {
  const root = target(path, true), { manifest, problems, count } = inspect(root);
  for (const p of problems) warn(words.step("problem", p.path, words.why[p.why]));
  if (problems.length) { warn(`${words.damaged(problems.length)}\n${words.repair}`); return 1; }
  say(words.setup(count, manifest.version, manifest.revision));
  if (hasUpstream(root)) {
    if (!upstream(root, "check").ok) say(words.upstreamNotReady);
  } else say(words.upstreamNotReady);
  if (!existsSync(join(root, "spec"))) { say(words.noSpec); return 3; }

  // The project's own copies do the work, so the result is the same as without this command.
  // The links between IDs read openapi.yaml with the YAML reader of the copy, so they are checked offline too. Only the contract check needs the packages.
  const ready = existsSync(join(root, HOME, "tools/contract/node_modules")), has = (name) => existsSync(join(root, "spec", name));
  const checks = [
    ["canvas", "blueprint/index.html", true, ["studio/build.mjs", ".", "--check"]],
    ["trace", "spec", true, ["tools/trace/trace.mjs", "check", "spec"]],
    ["contract", "spec/openapi.yaml", ready, ["tools/contract/contract.mjs", "check", "spec"]],
  ];
  // A canvas that nobody touched is not used when the project shows its screens in mockup.html. Its starter operations and links would only be noise.
  const canvasUnused = existsSync(join(root, "mockup.html")) && asDelivered(root, manifest, ["blueprint/index.html", "blueprint/mock.js", "blueprint/product.css", "blueprint/views.js"]);
  const left = prompts(root), skipped = [];
  let open = left.length > 0;
  say(words.check(words.checks.prompts, words.result[open ? "open" : "ok"]));
  for (const p of left) say(words.prompt(p));
  // Code of the project's own before the owner approved the complete mockup.
  const mockup = design(root);
  if (mockup?.code.length) say(words.mockup(mockup));
  if (mockup?.code.length && !mockup.approved) open = true;
  // Once the project has decided on its architecture, code may serve the API. A contract that still holds starter prompts is then a gap, not an early stage.
  // Whether it is built is read from code files of the project's own, with or without spec/DESIGN.md.
  const adrs = decisions(root), starterApi = adrs.length > 0 && left.some((p) => p.path === "spec/openapi.yaml"), ownCode = starterApi ? (mockup ? mockup.code : codeFiles(root)) : [];
  for (const [name, needs, able, [script, ...args]] of checks) {
    if (name === "canvas" && canvasUnused) { say(words.check(words.checks.canvas, words.result.unused)); continue; }
    if (name === "contract" && starterApi) { say(words.check(words.checks.contract, words.result.open)); say(words.starterContract(adrs, ownCode)); open = true; continue; }
    const run = existsSync(join(root, needs)) && able ? spawnSync(process.execPath, [join(HOME, script), ...args], { cwd: root, encoding: "utf8" }) : null;
    const result = !existsSync(join(root, needs)) ? (name === "contract" && has("OPERATIONS.md") ? "operations" : "absent") : !able ? "skipped" : run.status === 0 ? "ok" : run.status === 1 ? "open" : run.status === 3 ? "unfilled" : "failed";
    say(words.check(words.checks[name], words.result[result]));
    if (run?.status) say(`${run.stdout}${run.stderr}`.trimEnd().replace(/^/gm, "  "));
    // A check that did not run found nothing. It is reported apart from what is open.
    if (result === "skipped") skipped.push(words.checks[name]);
    else if (!["ok", "absent", "operations"].includes(result)) open = true;
  }
  if (skipped.length) say(words.install);
  if (has("openapi.yaml")) {
    const data = fixtures(root);
    if (data) say(words.fixtures(data, ready));
    if (data && !data.compared && !data.answers) open = true;
  }
  const { lanes, examples, gaps } = handoff(root), started = left.some((p) => p.path === "spec/HANDOFF.md");
  say(words.check(words.checks.handoff, words.result[gaps.length ? "open" : started ? "unfilled" : "ok"]));
  for (const gap of gaps) say(words.gap(gap));
  if (!gaps.length) say(started && examples ? words.exampleLanes(lanes) : words.lanes(lanes));
  if (gaps.length) open = true;

  const code = open ? 3 : skipped.length ? 4 : 0;
  if (full) return open || skipped.length ? 3 : 0; // the full check needs every structural check
  say(open ? words.stillOpen(left.length > 0 && !starterApi, skipped, starterApi ? (ownCode.length ? "built" : "decided") : null) : skipped.length ? words.notRunOnly(skipped) : words.allGood);
  say(words.notRun([...(has("provider-cases.json") ? ["cases"] : []), ...(has("journeys.json") ? ["journeys"] : [])]));
  return code;
}

async function main() {
  if (Number(process.versions.node.split(".")[0]) < 20) throw new Stop("node", process.versions.node);
  let options, args;
  try {
    ({ values: options, positionals: args } = parseArgs({ allowPositionals: true, options: { "no-upstream": { type: "boolean" }, small: { type: "boolean" }, full: { type: "boolean" }, "dry-run": { type: "boolean" }, plain: { type: "boolean" }, version: { type: "boolean" }, help: { type: "boolean", short: "h" } } }));
  } catch (e) { throw new Stop("arguments", e.message.split(". ")[0]); }
  const [command, path, ...more] = args;
  if (options.version) { say(VERSION); return 0; }
  if (options.help) { say(words.usage); return 0; }
  if ((options["no-upstream"] || options.small) && command !== "init") throw new Stop("arguments");
  if (options.full && command !== "check") throw new Stop("arguments");
  if (IS_COPY && (command === "remove" || (command === "init" && !options.small))) throw new Stop("copy", command);
  if (command === "init" && path && !more.length) return init(path, options["dry-run"], options["no-upstream"], options.small);
  if (command === "remove" && path && !more.length) return removal(path, options["dry-run"]);
  if (command === "check" && path && !more.length && !options["dry-run"]) {
    if (!options.full) return check(path);
    try {
      const { full } = await import("./full.mjs");
      return await full(target(path, true), check(path, true));
    } finally { say(words.excluded); }
  }
  throw new Stop("arguments");
}

try { process.exitCode = await main(); } catch (e) {
  warn(e instanceof Stop ? words.stop[e.code](e.detail) : words.failed(e.message));
  if (e.written !== undefined) warn(words.written(e.written));
  if (e.deleted !== undefined) warn(words.deleted(e.deleted));
  process.exitCode = 2;
}
