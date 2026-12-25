// Fill the studio of one project from its specification files.
//   node karsa/studio/build.mjs <project>          write blueprint/data.js and list what is still open
//   node karsa/studio/build.mjs <project> --check  write nothing, fail on stale data or an open point
// Exit code 0 means done, 1 means a failed check or an unreadable project. Needs Node 20 and no packages.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import vm from "node:vm";

const NEARLY = [[/^openapi\.(yml|json)$/, "openapi.yaml"], [/^(design-)?tokens\.(ya?ml|json5)$/, "tokens.json"]];
export const READS = /\.md$|^openapi\.yaml$|^tokens\.json$/;

const folder = (project) => (existsSync(join(project, "spec")) ? join(project, "spec") : project);

/** Text of every specification file, from spec/ or from the project folder itself. */
export function readFiles(project) {
  const dir = folder(project);
  const names = readdirSync(dir).filter((f) => READS.test(f) && f !== "README.md").sort();
  if (!names.length) throw new Error(`no specification files in ${dir}, start with a copy of karsa/templates/`);
  return Object.fromEntries(names.map((f) => [f, readFileSync(join(dir, f), "utf8").replace(/\r\n/g, "\n")]));
}

export const dataFile = (files) =>
  "// Generated from the specification files by karsa/studio/build.mjs. Edit those files, then build again.\n" +
  `Studio.load({\n${Object.entries(files).map(([f, text]) => `  ${JSON.stringify(f)}: ${JSON.stringify(text)},`).join("\n")}\n});\n`;

/** Where a script of the page failed, such as "views.js line 12". */
const place = (e, name) => { const at = String(e?.stack).match(name ? new RegExp(`${name.replace(/\W/g, "\\$&")}:(\\d+)`) : /([\w.-]+\.js):(\d+)/); return !at ? name || "a script" : name ? `${name} line ${at[1]}` : `${at[1]} line ${at[2]}`; };

/** Run the scripts of a page in order, without a browser. Studio.start() is the only call that needs one, or a stand-in through `globals`. */
export function loadPage(index, swap = {}, globals = {}) {
  const page = readFileSync(index, "utf8"), box = vm.createContext({ URLSearchParams, structuredClone, ...globals });
  for (const [, src] of page.matchAll(/<script src="([^"]+)"/g)) {
    const file = join(dirname(index), src);
    try { vm.runInContext(swap[src] ?? readFileSync(file, "utf8"), box, { filename: file }); } catch (e) { throw new Error(`${place(e, basename(file))}: ${e.message}`, { cause: e }); }
  }
  return vm.runInContext("Studio", box);
}

/** Open points of a filled studio, in words that name the ID or file to fix. */
export function review(Studio) {
  const x = Studio.project(), open = [...(x.problems || [])];
  const drawn = (what, draw) => { try { if (/undefined|NaN|\[object /.test(draw())) open.push(`${what} shows a missing value`); } catch (e) { open.push(`${what} cannot be drawn, ${place(e)}: ${e.message}`); } };
  for (const [key, board] of Object.entries(x.boards)) drawn(`board ${key}`, board.html);
  for (const [id, c] of Object.entries(x.components)) for (const s of c.states || []) {
    for (const [v] of c.variants || [[]]) for (const [z] of c.sizes || [[]]) drawn(`${id} in state ${[s, v, z].filter(Boolean).join(", ")}`, () => c.demo(s, v, z));
    if (c.try) drawn(`the example to try of ${id} in state ${s}`, () => { const data = { state: s, ...c.try.make?.(s) }; return c.try.html ? c.try.html(data, c.variants?.[0][0], c.sizes?.[0][0]) : c.demo(s); });
  }
  for (const { id, pass } of x.tests?.results() || []) if (!pass) open.push(`${id} fails against the mock`);
  for (const [key, scene] of Object.entries(x.prototype?.scenes || {})) if (!scene.make()) open.push(`scenario ${key} has no starting state`);
  return open;
}

export function build(project, { check = false } = {}) {
  const index = join(project, "blueprint/index.html"), target = join(project, "blueprint/data.js");
  if (!existsSync(index)) throw new Error(`${index} is missing, copy karsa/templates/blueprint/ into the project first`);
  const text = dataFile(readFiles(project)), saved = existsSync(target) ? readFileSync(target, "utf8") : "", stale = check && saved !== text;
  if (!check && saved !== text) writeFileSync(target, text);
  const Studio = loadPage(index, { "data.js": text }), open = review(Studio);
  for (const f of readdirSync(folder(project))) for (const [like, name] of NEARLY) if (like.test(f)) open.push(`${f} is not read, save it as ${name}`);
  if (stale) open.unshift("blueprint/data.js is out of date, build again without --check");
  return { Studio, open };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2), check = args.includes("--check"), project = args.find((a) => !a.startsWith("--"));
  if (!project) { console.error("Usage: node karsa/studio/build.mjs <project> [--check]"); process.exit(1); }
  try {
    const { Studio, open } = build(resolve(project), { check }), x = Studio.project();
    console.log(`${x.name}: ${Object.keys(x.boards).length} boards from ${Object.keys(Studio.files).length} files, ${open.length} open points`);
    for (const line of open) console[check ? "error" : "log"]("- " + line);
    if (check && open.length) process.exit(1);
    if (!check) console.log(`Open ${join(project, "blueprint/index.html")} in a browser`);
  } catch (e) { console.error(`Could not build ${project}: ${e.message}`); process.exit(1); }
}
