// Check the trace table of a specification, or list what a change touches. See docs/TRACEABILITY.md.
//   node tools/trace/trace.mjs check <directory>... [--json]
//   node tools/trace/trace.mjs impact <ID> <directory> [--json]
// Exit code 0: in order. 1: the specification has problems. 2: the command could not run. 3: nothing is wrong, but it is not filled in yet.
import { existsSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { find } from "../contract/read.mjs";
import { HOMES, TRACE, TRACED, impactOf, readSpec } from "./spec.mjs";

const USAGE = "Usage: trace.mjs check <directory>... [--json] | impact <ID> <directory> [--json]";
const args = process.argv.slice(2), json = args.includes("--json"), [command, ...rest] = args.filter((a) => a !== "--json");
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const directory = (path) => { if (!existsSync(path) || !statSync(path).isDirectory()) throw new Error(`${path} is not a directory`); return path; };
const nameOf = (dir) => { const near = relative(process.cwd(), dir) || "."; return near.startsWith("..") ? dir : near; };
const read = (dir) => readSpec(nameOf(dir));
/** Problems of one or more specifications as an exit code. One real problem outweighs every open prompt. */
const verdict = (problems) => (!problems.length ? 0 : problems.every((p) => p.kind === "unfilled") ? 3 : 1);
const line = ({ kind, ids, at, message }) => `${kind}${ids.length ? ` · ${ids.join(", ")}` : ""} · ${message}\n${at.map((a) => `    ${a}`).join("\n")}`;

function count(spec) {
  const kinds = Object.entries(TRACED).map(([kind, name]) => [`${name}s`, [...spec.defined.values()].filter((d) => d.kind === kind).length]);
  return { ...Object.fromEntries(kinds), rows: spec.rows.length, leftOut: spec.exceptions.size };
}

async function check(paths) {
  const dirs = [...new Set(paths.flatMap((path) => find(directory(path), [TRACE, "PRD.md"]).map(dirname)))];
  if (!dirs.length) throw new Error(`No ${TRACE} or PRD.md found`);
  const specs = [];
  for (const dir of dirs) specs.push(await read(dir));
  const ok = specs.every((spec) => !spec.problems.length);
  if (json) console.log(JSON.stringify({ ok, specs: specs.map((s) => ({ spec: s.dir, ok: !s.problems.length, count: count(s), problems: s.problems, notes: s.notes })) }, null, 2));
  else for (const spec of specs) {
    for (const note of spec.notes) console.log(`  note · ${note}`);
    const c = count(spec);
    if (spec.problems.length) console.error(`${spec.dir} ${verdict(spec.problems) === 3 ? `is not filled in yet, ${plural(spec.problems.length, "open point")}` : `failed, ${plural(spec.problems.length, "problem")}`}\n- ${spec.problems.map(line).join("\n- ")}`);
    else console.log(`${spec.dir}: ${Object.values(TRACED).map((name) => plural(c[`${name}s`], name)).join(", ")} linked in ${plural(c.rows, "row")}${c.leftOut ? `, ${c.leftOut} left out with a reason` : ""}`);
  }
  return verdict(specs.flatMap((s) => s.problems));
}

async function impact(id, path) {
  if (![TRACE, "PRD.md"].some((name) => existsSync(join(directory(path), name)))) throw new Error(`${path} is no specification. It holds neither ${TRACE} nor PRD.md`);
  const spec = await read(path), found = impactOf(spec, id), exists = spec.defined.has(id) || found.rows.length > 0;
  const ok = exists && !spec.problems.length;
  if (json) { console.log(JSON.stringify({ ok, spec: spec.dir, exists, ...found, problems: spec.problems }, null, 2)); return exists ? verdict(spec.problems) : 1; }
  if (!exists) { console.error(`${id} is not defined in ${spec.dir}. IDs come from ${[...new Set(Object.values(HOMES).flat())].join(", ")}`); return 1; }
  const list = (title, items) => { console.log(`\n${title}${items.length ? "" : ": none linked"}`); for (const item of items) console.log(`  ${item}`); };
  console.log(`${id}${found.title ? ` · ${found.title}` : ""}\n  ${found.at || "defined nowhere"}`);
  if (found.leftOut) console.log(`  left out of the trace table: ${found.leftOut}`);
  for (const [name, items] of Object.entries(found.affected)) if (items.length || !["requirements", "rules"].includes(name))
    list(name === "rules" && spec.defined.get(id)?.kind === "BR" ? "Rules in the same rows" : name[0].toUpperCase() + name.slice(1), items.map((i) => `${i.id}${i.title ? ` · ${i.title}` : ""}${i.at ? ` (${i.at})` : ""}`));
  if (found.named.length) list(`Named in its own entry. ${id} is in no row, so run impact for each of these`, found.named.map((i) => `${i.id}${i.title ? ` · ${i.title}` : ""}`));
  list("Fixtures", found.fixtures.map((f) => join(spec.dir, f)));
  if (found.contractData.length) list("Contract data of these operations", found.contractData.map((c) => `${c.section} · ${c.name} · ${c.schema} · ${c.data}`));
  list("Also named in", found.mentions);
  if (spec.problems.length) console.error(`\n${spec.dir} has ${plural(spec.problems.length, verdict(spec.problems) === 3 ? "open point" : "problem")}, so this list may be incomplete. Run: trace.mjs check ${spec.dir}`);
  return verdict(spec.problems);
}

try {
  if (rest.some((a) => a.startsWith("-"))) throw new Error(USAGE);
  if (command === "check" && rest.length) process.exitCode = await check(rest);
  else if (command === "impact" && rest.length === 2) process.exitCode = await impact(...rest);
  else throw new Error(USAGE);
} catch (e) {
  if (json) console.log(JSON.stringify({ ok: false, error: e.message }));
  else console.error(e.message);
  process.exitCode = 2;
}
