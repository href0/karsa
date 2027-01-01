// Plan, write and check the files of one project. Never writes outside it and never replaces a file somebody changed.
import { constants, copyFileSync, linkSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, rmdirSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { AGENTS, HOME, MANIFEST, ROOT, Stop, TOOL, VERSION, digest } from "./source.mjs";

const FORMAT = 1;

const look = (path) => { try { return lstatSync(path); } catch (e) { if (e.code === "ENOENT" || e.code === "ENOTDIR") return null; throw e; } };
const within = (root, path) => { const way = relative(root, path); return way !== ".." && !way.startsWith(`..${sep}`) && !isAbsolute(way); };

/** The real path of a project, which may not exist yet. The copy inside a project may look at that project, but never write. */
export function target(path, looking = false) {
  let at = resolve(path), rest = [];
  while (!look(at)) { rest.unshift(basename(at)); at = dirname(at); }
  try { at = realpathSync(at); } catch { throw new Stop("notFolder", path); }
  if (!statSync(at).isDirectory()) throw new Stop("notFolder", path);
  const root = join(at, ...rest);
  if (within(ROOT, root)) throw new Stop("insideTool", root);
  if (!looking && join(root, HOME) === ROOT) throw new Stop("toolInTheWay", root);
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
  return { version: data.version, revision: data.revision, profile: data.profile === "small" ? "small" : "full", files: new Map(files) };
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
  const before = readManifest(root), old = before?.files || new Map(), places = new Map(), steps = [];
  // A full setup that is made small. Its starters that nobody changed take the small version, whose links lead to the toolkit's templates.
  const shrinking = source.profile === "small" && Boolean(before) && before.profile !== "small";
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
    if (item.kind === "project") return shrinking && recorded?.sha256 === now ? { action: "update", file, now } : { action: "keep", why: "yours" };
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
  // A full setup that is made small loses the starters and the canvas that a small setup does not deliver, as long as nobody changed them.
  // Later runs of a small setup carry the starters that it kept over without a word.
  if (shrinking) for (const step of shrink(root, old, source, steps)) {
    steps.push(step);
    if (step.action === "keep") files.set(step.path, old.get(step.path));
  } else if (source.profile === "small") for (const [path, f] of old) if (f.kind === "project" && !files.has(path) && !source.files.has(path)) files.set(path, f);

  const text = { format: FORMAT, tool: TOOL.name, version: VERSION, revision: source.revision, ...(source.profile === "small" ? { profile: "small" } : {}), studio: source.studio, skills: source.skills, files: Object.fromEntries([...files].sort(([a], [b]) => (a < b ? -1 : 1))) };
  const data = Buffer.from(`${JSON.stringify(text, null, 2)}\n`), item = { kind: "toolkit", data, sha256: digest(data) }, at = locate(root, MANIFEST);
  if (at.problem) steps.push({ path: MANIFEST, action: "conflict", why: at.problem });
  else {
    const now = at.found ? digest(readFileSync(at.file)) : null;
    steps.push({ path: MANIFEST, item, file: at.file, now, action: now === item.sha256 ? "same" : now ? "update" : "create" });
  }
  return steps;
}

/** The canvas files that people edit. blueprint/data.js is built from the specification, so it tells nothing about whether somebody used the canvas. */
const CANVAS = ["blueprint/index.html", "blueprint/mock.js", "blueprint/product.css", "blueprint/views.js"];

/** The digest of a plain file of the project, or null when it is missing, a link or behind a link that leads elsewhere. */
function now(root, path) {
  const { file, found, problem } = locate(root, path);
  return problem || !found?.isFile() ? null : digest(readFileSync(file));
}

/** Whether every one of these files is still exactly as the setup delivered it. */
export const asDelivered = (root, manifest, paths) => paths.every((path) => manifest.files.has(path) && now(root, path) === manifest.files.get(path).sha256);

/** The steps that make a full setup small: delete a starter or the canvas that is still as delivered, keep one that somebody changed. The canvas goes as a whole or stays. */
function shrink(root, old, source, planned) {
  const unused = [...old].filter(([path, f]) => f.kind === "project" && !source.files.has(path) && /^(spec|blueprint)\//.test(path) && now(root, path));
  const canvasUsed = CANVAS.some((path) => old.has(path) && now(root, path) && now(root, path) !== old.get(path).sha256);
  const steps = unused.map(([path, f]) => {
    const hash = now(root, path), changed = path.startsWith("blueprint/") ? canvasUsed : hash !== f.sha256;
    return changed ? { path, action: "keep", why: "notSmall" } : { path, action: "delete", why: "unused", file: locate(root, path).file, now: hash };
  });
  // A starter that a file of the specification still links to stays, so that no link breaks. The text that stays is the new one where the plan writes one.
  const text = (path) => { const step = planned.find((s) => s.path === path); return step && ["create", "update"].includes(step.action) ? step.item.data.toString("utf8") : textOf(root, path); };
  const literal = (word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  for (let changed = true; changed;) {
    changed = false;
    const staying = [...new Set([...planned.map((s) => s.path), ...steps.filter((s) => s.action === "keep").map((s) => s.path)])].filter((p) => /^spec\/[^/]+\.md$/.test(p) && !steps.some((s) => s.path === p && s.action === "delete"));
    for (const step of steps.filter((s) => s.action === "delete" && s.path.startsWith("spec/"))) {
      const link = new RegExp(`\\]\\(${literal(step.path.slice(5))}(?:[#)])`);
      if (staying.some((p) => link.test(text(p)))) { Object.assign(step, { action: "keep", why: "linked" }); changed = true; }
    }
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
      if (action === "delete") {
        if (at.problem || at.file !== file || !at.found?.isFile() || digest(readFileSync(file)) !== now) throw new Stop("changed", path);
        unlinkSync(file);
        tidy(root, parents(path));
        continue;
      }
      if (action !== "create" && action !== "update") continue;
      if (at.problem || at.file !== file || Boolean(at.found) !== (action === "update")) throw new Stop("changed", path);
      mkdirSync(dirname(file), { recursive: true });
      place(file, item.data, { action, now });
      done++;
    }
  } catch (e) { e.written = done; throw e; }
  return done;
}

/** Whether the setup may own this place. A manifest that names another one, for example after an edit by hand, is not followed there. */
const isPlace = (path) => path.startsWith(`${HOME}/`) || AGENTS.some((folder) => path.startsWith(`${folder}/${TOOL.prefix}-`));

/**
 * Decide what a removal takes away, without deleting. Only a file that the manifest lists and that is still exactly as it was written. Actions:
 *   delete   will be deleted
 *   keep     changed, no longer a plain file, or not from the setup. `why` says which
 */
export function planRemoval(root, separatelyRemoved = new Set()) {
  const manifest = readManifest(root);
  if (!manifest) throw new Stop("nothingToRemove", root);
  const steps = [], seen = new Set(), paths = [...manifest.files.keys()].filter(isPlace), listed = new Set([...paths, MANIFEST]), folders = new Set(paths.flatMap(parents));
  for (const [path, f] of manifest.files) {
    if (!isPlace(path)) { if (f.kind !== "project") steps.push({ path, action: "keep", why: "foreign" }); continue; }
    const { file, found, problem } = locate(root, path);
    if (file && look(file + TEMPORARY)?.isFile()) steps.push({ path: path + TEMPORARY, action: "delete", now: digest(readFileSync(file + TEMPORARY)) });
    if (problem) { steps.push({ path, action: "keep", why: problem }); continue; }
    if (!found || seen.has(file)) continue; // gone already, or the same file through a link
    seen.add(file);
    const now = found.isFile() ? digest(readFileSync(file)) : null;
    if (now === f.sha256) steps.push({ path, action: "delete", now });
    else steps.push({ path, action: "keep", why: now ? "edited" : found.isDirectory() ? "folder" : "link" });
  }
  // What somebody or another program put into the folders of the setup. A folder without anything from the setup is named once.
  const others = (folder) => {
    const at = locate(root, folder);
    if (!at.found?.isDirectory()) return;
    for (const e of readdirSync(at.file, { withFileTypes: true })) {
      const path = `${folder}/${e.name}`;
      if (separatelyRemoved.has(path)) continue;
      if (folders.has(path)) others(path);
      else if (!listed.has(path) && !steps.some((s) => s.path === path)) steps.push({ path: e.isDirectory() ? `${path}/` : path, action: "keep", why: "extra" });
    }
  };
  for (const folder of [HOME, ...new Set(paths.filter((p) => !p.startsWith(`${HOME}/`)).map((p) => p.split("/").slice(0, 3).join("/")))]) others(folder);
  // Installed packages stay hidden from Git as long as they are there.
  const hides = steps.find((s) => s.path === `${HOME}/.gitignore` && s.action === "delete");
  if (hides && steps.some((s) => s.why === "extra" && s.path.startsWith(`${HOME}/`))) Object.assign(hides, { action: "keep", why: "hides" });

  steps.sort((a, b) => (a.path < b.path ? -1 : 1));
  steps.push({ path: MANIFEST, action: "delete", now: digest(readFileSync(locate(root, MANIFEST).file)) });
  return steps;
}

const parents = (path) => path.split("/").slice(0, -1).map((_, i, all) => all.slice(0, i + 1).join("/"));

/** Carry out a removal. Every file is compared again right before it is deleted. The manifest goes last, so an interrupted run can be repeated. */
export function remove(root, steps) {
  const paths = [...readManifest(root).files.keys()].filter(isPlace);
  let done = 0;
  try {
    for (const { path, action, now } of steps) {
      if (action !== "delete") continue;
      if (path === MANIFEST) tidy(root, paths.flatMap(parents));
      const { file, found } = locate(root, path);
      if (!found?.isFile() || digest(readFileSync(file)) !== now) throw new Stop("changed", path);
      unlinkSync(file);
      done++;
    }
    tidy(root, [HOME]);
  } catch (e) { e.deleted = done; throw e; }
  return done;
}

/** Take away folders of the setup that are empty now. A link stays, and so does the folder it leads to. */
function tidy(root, folders) {
  const all = [...new Set(folders)].sort((a, b) => b.split("/").length - a.split("/").length).map((path) => ({ path, ...locate(root, path) })).filter((f) => f.found);
  const linked = new Set(all.filter((f) => f.found.isSymbolicLink()).map((f) => { try { return realpathSync(f.file); } catch { return null; } }));
  for (const { file, found } of all) {
    if (!found.isDirectory() || linked.has(file)) continue;
    try { rmdirSync(file); } catch (e) { if (!["ENOTEMPTY", "EEXIST", "ENOENT"].includes(e.code)) throw e; }
  }
}

/** Lines in the project's own files that still name the setup, by file. */
export function mentions(root) {
  const names = new RegExp(`(?<![\\w-])${TOOL.prefix}[/-]\\w`), files = ["AGENTS.md", "CLAUDE.md"];
  for (const folder of ["spec", "blueprint"]) { try { files.push(...readdirSync(join(root, folder)).filter((f) => f !== "data.js").sort().map((f) => `${folder}/${f}`)); } catch { /* not there */ } }
  return files.map((path) => ({ path, lines: textOf(root, path).split("\n").flatMap((line, i) => (names.test(line) ? [i + 1] : [])) })).filter((f) => f.lines.length);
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

/** Starter prompts such as <role> that are still in AGENTS.md or the specification, by file. Only the exact words of the starter files count. */
export function prompts(root) {
  const found = [];
  for (const [path, from] of [["AGENTS.md", "project/AGENTS.md"], ...readdirSync(join(root, "spec")).filter((f) => /\.(md|yaml)$/.test(f)).sort().map((f) => [`spec/${f}`, f])]) {
    const all = (text) => [...text.matchAll(/<[^<>\n]+>/g)], starter = new Set(all(textOf(root, `${HOME}/templates/${from}`)).map((m) => m[0]));
    const text = withoutCode(textOf(root, path)), left = all(text).filter((m) => starter.has(m[0]));
    if (left.length) found.push({ path, count: left.length, first: left[0][0], line: text.slice(0, left[0].index).split("\n").length });
  }
  return found;
}

/** Decisions of the project's own in spec/ARCHITECTURE.md: ADR headings whose title is not the starter prompt, proposed or accepted alike. */
export function decisions(root) {
  return [...withoutCode(textOf(root, "spec/ARCHITECTURE.md")).matchAll(/^#{2,3} (ADR-\d+)\s*[·:\-–—]\s*(.*)$/gm)].filter(([, , title]) => title.trim() && !/^<[^<>\n]+>$/.test(title.trim())).map(([, id]) => id);
}

/** What spec/HANDOFF.md lacks for a person who starts from it alone. Looks for the labels of the starter file and for a task list per lane. Whether the words are right is for a reviewer. */
export function handoff(root) {
  const text = textOf(root, "spec/HANDOFF.md"), starter = textOf(root, `${HOME}/templates/HANDOFF.md`), gaps = [];
  const literal = (word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), cells = (row) => row.trim().replace(/^\||(?<!\\)\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim());
  for (const [, label] of starter.split(/^## /m)[0].matchAll(/^- ([^:\n]+):/gm)) if (!new RegExp(`^[-*] \\**${literal(label)}\\**:\\**[ \\t]*(?:\\S|\\n[ \\t]+\\S)`, "m").test(text)) gaps.push({ what: "label", name: label });
  const table = (text) => {
    const lines = text.split(/\r?\n/), head = lines.findIndex((line) => /^\|\s*Lane\s*\|/.test(line)), end = lines.findIndex((line, i) => i > head && !line.startsWith("|"));
    return head < 0 ? { lanes: [], columns: [] } : { lanes: lines.slice(head + 2, end < 0 ? undefined : end).map(cells), columns: cells(lines[head]) };
  };
  const { lanes, columns } = table(text), plain = (words) => words.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*`]/g, "").trim().toLowerCase();
  // A section reaches to the next heading of its own level, so a lane may have headings of its own.
  const sections = [...text.matchAll(/^(#{2,6}) (.*)$/gm)].map(({ 0: all, 1: level, 2: title, index }) => [plain(title), text.slice(index + all.length).split(new RegExp(`^#{1,${level.length}} `, "m"))[0]]);
  for (const [name, ...rest] of lanes) {
    // A dash or an empty name means "no lanes". The starter lets that section go, so the message says how.
    if (/^[-–—]*$/.test(plain(name))) { gaps.push({ what: "none", name }); continue; }
    columns.slice(1).forEach((column, i) => { if (!rest[i]) gaps.push({ what: "cell", name, column }); });
    if (!sections.some(([title, body]) => title.includes(plain(name)) && /^\s*(?:\d+[.)]|[-*]) \S/m.test(body))) gaps.push({ what: "tasks", name });
  }
  const names = (rows) => rows.map(([name]) => name).filter((name) => !/^[-–—]*$/.test(plain(name)));
  // The lanes of the starter are examples. A project that still has them has named no work packages of its own.
  const own = names(lanes), examples = names(table(starter).lanes);
  return { lanes: own, examples: own.length > 0 && own.join("\n") === examples.join("\n"), gaps };
}

/** Which records of spec/fixtures.json the contract check compares, by the entries under `valid` in contract-cases.json, and whether provider cases start from them. Null without such a file. */
export function fixtures(root) {
  if (!look(join(root, "spec/fixtures.json"))) return null;
  const parse = (name) => { try { return JSON.parse(textOf(root, `spec/${name}`)); } catch { return undefined; } };
  const data = parse("fixtures.json"), valid = parse("contract-cases.json")?.valid;
  if (data === undefined) return { unreadable: true };
  const compared = (Array.isArray(valid) ? valid : []).filter((c) => c?.file === "fixtures.json").map((c) => c.at || "");
  const left = (value, at) => (compared.includes(at) ? [] : compared.some((c) => c.startsWith(`${at}/`)) ? Object.entries(value ?? {}).flatMap(([key, v]) => left(v, `${at}/${key.replace(/~/g, "~0").replace(/\//g, "~1")}`)) : [at]);
  return { compared: compared.length, answers: /"\$from"\s*:\s*"fixtures\.json/.test(textOf(root, "spec/provider-cases.json")), left: compared.length ? left(data, "") : [] };
}

const CODE = /\.(?:[cm]?[jt]sx?|vue|svelte|html?|css|scss|py|rb|go|rs|java|kts?|swift|dart|php|gs|cs)$/i;
/** Files of the project's own that are not code: the toolkit, the specification, the canvas and the mockup or prototype files that the skills write before anything is built. */
const NOT_CODE = new Set([HOME, "spec", "blueprint", "mockup.html", "prototype.html", "showcase.html"]);

/** Up to three code files of the project's own, outside the toolkit, the specification, the canvas and the mockup. */
export function codeFiles(root) {
  const code = [];
  const walk = (folder, depth) => {
    for (const entry of readdirSync(join(root, folder), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (code.length === 3) return;
      const path = folder ? `${folder}/${entry.name}` : entry.name;
      if (entry.name.startsWith(".") || entry.name === "node_modules" || (!folder && NOT_CODE.has(entry.name))) continue;
      if (entry.isDirectory() && depth < 4) walk(path, depth + 1);
      else if (entry.isFile() && CODE.test(entry.name)) code.push(path);
    }
  };
  walk("", 0);
  return code;
}

/** Up to three code files of the project's own, and whether spec/DESIGN.md records the owner's approval of the complete mockup with a dated "Mockup approved:" line. Null without spec/DESIGN.md. */
export function design(root) {
  if (!look(join(root, "spec/DESIGN.md"))) return null;
  return { approved: /^[-*] \**Mockup approved:\**[ \t]*\d{4}-\d{2}-\d{2}/m.test(textOf(root, "spec/DESIGN.md")), code: codeFiles(root) };
}
