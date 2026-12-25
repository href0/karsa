// Plan, write and check the files of one project. Never writes outside it and never replaces a file somebody changed.
import { constants, copyFileSync, linkSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { HOME, MANIFEST, ROOT, TOOL, VERSION, digest } from "./source.mjs";

const FORMAT = 1;

/** An expected reason to stop. `code` names a sentence in text.mjs. */
export class Stop extends Error { constructor(code, detail = "") { super(`${code} ${detail}`); this.code = code; this.detail = detail; } }

const look = (path) => { try { return lstatSync(path); } catch (e) { if (e.code === "ENOENT" || e.code === "ENOTDIR") return null; throw e; } };
const within = (root, path) => { const way = relative(root, path); return way !== ".." && !way.startsWith(`..${sep}`) && !isAbsolute(way); };

/** The real path of a project, which may not exist yet. */
export function target(path) {
  let at = resolve(path), rest = [];
  while (!look(at)) { rest.unshift(basename(at)); at = dirname(at); }
  try { at = realpathSync(at); } catch { throw new Stop("notFolder", path); }
  if (!statSync(at).isDirectory()) throw new Stop("notFolder", path);
  const root = join(at, ...rest);
  if (within(ROOT, root)) throw new Stop("insideTool", root);
  if (join(root, HOME) === ROOT) throw new Stop("toolInTheWay", root);
  return root;
}

/** Where a path of the project really is. A folder on the way may be a link, but only to a folder of the same project. */
export function locate(root, path) {
  const parts = path.split("/");
  let at = root;
  for (const [i, part] of parts.entries()) {
    const next = join(at, part), stat = look(next);
    if (!stat) return { file: join(at, ...parts.slice(i)), found: null };
    if (i === parts.length - 1) return { file: next, found: stat };
    try { at = realpathSync(next); } catch { return { problem: "blocked" }; }
    if (!within(root, at)) return { problem: "outside" };
    if (!statSync(at).isDirectory()) return { problem: "blocked" };
  }
}

/** Text of a file, also through a link inside the project, or nothing. */
export function textOf(root, path) {
  try { const file = realpathSync(join(root, path)); return within(root, file) && statSync(file).isFile() ? readFileSync(file, "utf8") : ""; } catch { return ""; }
}

export function readManifest(root) {
  const { file, found, problem } = locate(root, MANIFEST);
  if (problem || !found) return null; // plan() reports the problem as a conflict
  if (!found.isFile()) throw new Stop("badManifest", MANIFEST);
  let data;
  try { data = JSON.parse(readFileSync(file, "utf8")); } catch { throw new Stop("badManifest", MANIFEST); }
  if (data?.format > FORMAT) throw new Stop("newerManifest", MANIFEST);
  const files = data?.files && typeof data.files === "object" ? Object.entries(data.files) : null;
  const safe = ([path, f]) => /^[^/\\\p{Cc}]+(\/[^/\\\p{Cc}]+)*$/u.test(path) && !path.split("/").some((p) => p === "." || p === "..") && ["toolkit", "project", "leftover"].includes(f?.kind) && /^[0-9a-f]{64}$/.test(f.sha256);
  if (data?.format !== FORMAT || !files?.every(safe)) throw new Stop("badManifest", MANIFEST);
  return { version: data.version, revision: data.revision, files: new Map(files) };
}

/**
 * Decide what happens to every file, without writing. Actions:
 *   create, update   will be written. Only a file that is still exactly as the last run left it is updated
 *   same             already there
 *   keep             belongs to the project and differs, or was removed by the project
 *   conflict         the place is taken. `why` says by what. One conflict stops the whole run
 *   leftover         written by an earlier run, no longer part of the toolkit
 */
export function plan(root, source) {
  const old = readManifest(root)?.files || new Map(), places = new Map(), steps = [];
  const decide = (path, item) => {
    const { file, found, problem } = locate(root, path), recorded = old.get(path);
    if (problem) return { action: "conflict", why: problem };
    // Two folders can be one through a link, such as .claude/skills and .agents/skills.
    const twin = places.get(file);
    if (twin) return twin === item.sha256 ? { action: "same" } : { action: "conflict", why: "shared" };
    places.set(file, item.sha256);
    if (!found) return item.kind === "project" && recorded ? { action: "keep", why: "removed" } : { action: "create", file };
    if (found.isDirectory()) return { action: "conflict", why: "folder" };
    if (!found.isFile()) return item.kind === "project" ? { action: "keep", why: "yours" } : { action: "conflict", why: "link" };
    const now = digest(readFileSync(file));
    if (now === item.sha256) return { action: "same" };
    if (item.kind === "project") return { action: "keep", why: "yours" };
    if (recorded?.sha256 === now) return { action: "update", file, now };
    return { action: "conflict", why: recorded ? "edited" : "taken" };
  };
  for (const [path, item] of source.files) {
    // The page data describes the untouched starter files, so it only fits a project that has no specification yet.
    if (path === "blueprint/data.js" && !old.has(path) && look(join(root, "spec")) && !look(join(root, "blueprint", "data.js"))) continue;
    steps.push({ path, item, ...decide(path, item) });
  }

  steps.sort((a, b) => (a.path < b.path ? -1 : 1));

  const files = new Map();
  for (const { path, item, action } of steps) {
    if (action !== "keep") files.set(path, { kind: item.kind, sha256: item.sha256 });
    else if (old.has(path)) files.set(path, old.get(path));
  }
  for (const [path, f] of old) if (!source.files.has(path) && f.kind !== "project" && locate(root, path).found) {
    steps.push({ path, action: "leftover" });
    files.set(path, { kind: "leftover", sha256: f.sha256 });
  }

  const text = { format: FORMAT, tool: TOOL.name, version: VERSION, revision: source.revision, studio: source.studio, skills: source.skills, files: Object.fromEntries([...files].sort(([a], [b]) => (a < b ? -1 : 1))) };
  const data = Buffer.from(`${JSON.stringify(text, null, 2)}\n`), item = { kind: "toolkit", data, sha256: digest(data) }, at = locate(root, MANIFEST);
  if (at.problem) steps.push({ path: MANIFEST, action: "conflict", why: at.problem });
  else {
    const now = at.found ? digest(readFileSync(at.file)) : null;
    steps.push({ path: MANIFEST, item, file: at.file, now, action: now === item.sha256 ? "same" : now ? "update" : "create" });
  }
  return steps;
}

const TEMPORARY = `.${HOME}-tmp`;

/** Write the whole file next to its place first, so that a run cut off at any moment leaves the old file, the new one or none. */
function place(file, data, { action, now }) {
  const next = file + TEMPORARY;
  try {
    writeFileSync(next, data, { flag: "wx" });
    if (action === "update") {
      if (!look(file)?.isFile() || digest(readFileSync(file)) !== now) throw new Stop("changed", file);
      renameSync(next, file);
    } else {
      // A hard link never replaces a file that appeared in the meantime. Some file systems have none.
      try { linkSync(next, file); } catch (e) { if (e.code === "EEXIST") throw new Stop("changed", file); copyFileSync(next, file, constants.COPYFILE_EXCL); }
    }
  } finally { rmSync(next, { force: true }); }
}

/** Carry out a plan without conflicts. Every place is looked at again right before it is written. The manifest comes last. */
export function write(root, steps) {
  let done = 0;
  try {
    mkdirSync(root, { recursive: true });
    if (realpathSync(root) !== root) throw new Stop("changed", root);
    for (const { path, item, action, file, now } of steps) {
      const at = locate(root, path);
      // What an interrupted run left behind.
      if (at.file && look(at.file + TEMPORARY)?.isFile()) rmSync(at.file + TEMPORARY);
      if (action !== "create" && action !== "update") continue;
      if (at.problem || at.file !== file || Boolean(at.found) !== (action === "update")) throw new Stop("changed", path);
      mkdirSync(dirname(file), { recursive: true });
      place(file, item.data, { action, now });
      done++;
    }
  } catch (e) { e.written = done; throw e; }
  return done;
}

/** Compare a project with its manifest. */
export function inspect(root) {
  const manifest = readManifest(root);
  if (!manifest) throw new Stop("noManifest", root);
  const problems = [], count = { toolkit: 0, untouched: 0, edited: 0, removed: 0 };
  for (const [path, f] of manifest.files) {
    if (f.kind === "leftover") continue;
    const { file, found, problem } = locate(root, path), now = !problem && found?.isFile() ? digest(readFileSync(file)) : null;
    if (f.kind === "project") count[now === f.sha256 ? "untouched" : found ? "edited" : "removed"]++;
    else if (now === f.sha256) count.toolkit++;
    else problems.push({ path, why: problem || (!found ? "missing" : now ? "edited" : "link") });
  }
  return { manifest, problems, count };
}

/** Code in Markdown, blanked out so that every line keeps its number. No starter prompt stands in code. */
const withoutCode = (text) => text.replace(/^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ {0,3}\1[`~]*[ \t]*$|(`+)(?!`)[^\n]*?[^`\n]\2(?!`)/gm, (code) => code.replace(/[^\n]/g, " "));

/** Starter prompts such as <role> that are still in the specification, by file. Only the exact words of the starter files count. */
export function prompts(root) {
  const found = [];
  for (const name of readdirSync(join(root, "spec")).filter((f) => f.endsWith(".md")).sort()) {
    const all = (text) => [...text.matchAll(/<[^<>\n]+>/g)], starter = new Set(all(textOf(root, `${HOME}/templates/${name}`)).map((m) => m[0]));
    const text = withoutCode(textOf(root, `spec/${name}`)), left = all(text).filter((m) => starter.has(m[0]));
    if (left.length) found.push({ path: `spec/${name}`, count: left.length, first: left[0][0], line: text.slice(0, left[0].index).split("\n").length });
  }
  return found;
}
