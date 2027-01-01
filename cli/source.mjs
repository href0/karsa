// What this checkout copies into a project, and under which path. Reads the checkout, knows no target.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { READS, dataFile } from "../studio/build.mjs";

export const ROOT = realpathSync(fileURLToPath(new URL("..", import.meta.url)));
const read = (path) => readFileSync(join(ROOT, path));

/** Name and prefix of the toolkit. studio/text.js is the only place that stores them. */
export const TOOL = new Function(`${read("studio/text.js")};return STUDIO_TOOL`)();
export const VERSION = JSON.parse(read("cli/package.json")).version;
export const HOME = TOOL.prefix; // folder of the toolkit inside a project
export const MANIFEST = `${HOME}/manifest.json`;
/** Whether this is the copy inside a project. It has everything for `check` and too little to set up another project. */
export const IS_COPY = existsSync(join(ROOT, "manifest.json"));
/** An expected reason to stop. `code` names a sentence in text.mjs. */
export class Stop extends Error { constructor(code, detail = "") { super(`${code} ${detail}`); this.code = code; this.detail = detail; } }

const ONLINE = "https://github.com/href0/karsa";

const COPIED = ["LICENSE", "cli/main.mjs", "cli/full.mjs", "cli/package.json", "cli/project.mjs", "cli/source.mjs", "cli/text.mjs", "docs/CLIENT.md", "docs/CONTRACTS.md", "docs/DESIGN_INTELLIGENCE.md", "docs/JOURNEYS.md", "docs/PROVIDER_TESTS.md", "docs/TRACEABILITY.md", "docs/UPSTREAM.md", "docs/WORKFLOW.md", "licenses/ui-ux-pro-max-MIT.txt", "rules", "scripts/check_agent_links.py", "scripts/uipro.py", "skills", "studio", "templates", "tools/client", "tools/contract", "tools/journey", "tools/provider", "tools/trace", "tools/uipro"];
const SKIPPED = /^(\..*|node_modules|__pycache__|test\.mjs)$/;
// COMPONENTS.md is for an interface that exists already, and repeats the IDs of DESIGN.md. OPERATIONS.md replaces openapi.yaml, so a project copies it
// only when it has no HTTP API. client/ is the runtime that tools/client writes into a client
const NOT_A_STARTER = ["README.md", "LICENSE", "COMPONENTS.md", "OPERATIONS.md"];
export const AGENTS = [".agents/skills", ".claude/skills"];
/** The starter files of a small setup, `init --small`. The others stay in the toolkit's templates/ and are copied when a project needs them. There is no canvas. */
export const SMALL = new Set(["AGENTS.md", "CLAUDE.md", "spec/PRD.md", "spec/DESIGN.md", "spec/TESTS.md", "spec/TRACEABILITY.md", "spec/HANDOFF.md"]);

/** Hash of a file. Line endings do not count, because Git may change them in a checkout. */
export function digest(data) {
  const bytes = Buffer.from(data), text = bytes.includes(0) ? bytes : Buffer.from(bytes.toString("latin1").replace(/\r\n/g, "\n"), "latin1");
  return createHash("sha256").update(text).digest("hex");
}

/**
 * What Git knows about this checkout, or null for a copy without its own history, such as a downloaded archive.
 * A checkout that Git cannot or will not read stops the run, because nothing would tell its ignored files apart.
 * `files` leaves out what Git ignores. `changes` are files that the commit does not hold, whatever the user's settings hide.
 */
function history() {
  if (!existsSync(join(ROOT, ".git"))) return null;
  const { GIT_DIR, GIT_WORK_TREE, GIT_INDEX_FILE, ...env } = process.env; // set inside a Git hook, for another repository
  const git = (...args) => execFileSync("git", ["-C", ROOT, ...args], { encoding: "utf8", env, maxBuffer: 1e8, stdio: ["ignore", "pipe", "pipe"] }), list = (...args) => git(...args, "--", "cli", ...COPIED).split("\0").filter(Boolean);
  try {
    const top = realpathSync(git("rev-parse", "--show-toplevel").trim());
    if (top !== ROOT) throw new Error(`It reads ${top} instead.`);
    const changes = list("status", "--porcelain", "-z", "--no-renames", "--untracked-files=all").map((line) => line.slice(3)).sort();
    return { files: new Set(list("ls-files", "-z", "-co", "--exclude-standard")), changes, revision: git("rev-parse", "HEAD").trim() + (changes.length ? "-dirty" : "") };
  } catch (e) { throw new Stop("noGit", (e.stderr || e.message).trim()); }
}

/** Files below a path of the checkout, without generated ones, without what Git ignores and without skills of others. */
function walk(path, known) {
  if (statSync(join(ROOT, path)).isFile()) {
    if (known && !known.has(path)) return [];
    if (/[\\\p{Cc}]/u.test(path)) throw new Error(`${JSON.stringify(path)} has a name that not every system can store`);
    return [path];
  }
  return readdirSync(join(ROOT, path), { withFileTypes: true }).filter((e) => !SKIPPED.test(e.name) && !(known && e.isSymbolicLink() && !known.has(`${path}/${e.name}`)) && !(path === "skills" && e.isDirectory() && !e.name.startsWith(`${TOOL.prefix}-`)))
    .flatMap((e) => { if (e.isSymbolicLink()) throw new Error(`${path}/${e.name} is a link and cannot be copied`); return walk(`${path}/${e.name}`, known); }).sort();
}

/** Paths in a copied text still point to the right file: links, page scripts, and commands written from the root. `toolkit` and `starters` map a path here to its path in a project. */
function adapt(text, from, to, toolkit, starters) {
  const own = !to.startsWith(`${HOME}/`), has = (path) => toolkit.has(path) || [...toolkit.keys()].some((f) => f.startsWith(`${path}/`));
  const link = (target) => {
    const [, path, rest] = target.match(/^([^#?]*)(.*)$/);
    if (!path || /^([a-z]+:|\/)/i.test(path)) return target;
    const source = posix.join(posix.dirname(from), path).replace(/\/$/, ""), slash = path.endsWith("/") ? "/" : "";
    const place = (own && starters.get(source)) || toolkit.get(source) || (has(source) && `${HOME}/${source}`);
    if (place) return posix.relative(posix.dirname(to), place) + slash + rest;
    if (source.startsWith("../") || source === "..") return target;
    // Whatever the project does not receive is read online. A checkout without examples/ still links to them, so a missing path counts too.
    const folder = existsSync(join(ROOT, source)) ? statSync(join(ROOT, source)).isDirectory() : slash || !posix.extname(source);
    return `${ONLINE}/${folder ? "tree" : "blob"}/main/${source}${rest}`;
  };
  if (from.endsWith(".md")) text = text.replace(/\]\(([^)\s]+)\)/g, (_, target) => `](${link(target)})`);
  // The page in templates/blueprint/ is written for its place in a project, where studio/ would be next to it.
  if (from.endsWith(".html")) text = text.replace(/(src|href)="\.\.\/([^"]+)"/g, (all, name, path) => (has(path) ? `${name}="../${HOME}/${path}"` : all));
  return text.replace(/(^|[ `])((?:cli|docs|licenses|rules|scripts|skills|studio|templates|tools)\/(?:[\w./-]*[\w/])?)/gm, (all, before, path) => (path.startsWith("skills/") || has(path.replace(/\/$/, "")) ? `${before}${HOME}/${path}` : all));
}

/**
 * Everything a project receives, by its path there. `kind` is "toolkit" for files nobody edits and "project" for files that belong to the project from then on.
 * `profile` "small" delivers only the starter files in SMALL. The toolkit is the same.
 */
export function collect(profile = "full") {
  if (IS_COPY) return fromCopy(profile);
  const git = history(), sources = COPIED.flatMap((path) => walk(path, git?.files)), files = new Map();
  const toolkit = new Map([...sources.map((f) => [f, `${HOME}/${f}`]), ["cli/toolkit/README.md", `${HOME}/README.md`], ["cli/toolkit/gitignore", `${HOME}/.gitignore`]]);
  const starters = starterPlaces(sources, profile);
  const add = (from, to, kind) => {
    const raw = read(from);
    files.set(to, { kind, data: raw.includes(0) ? raw : Buffer.from(adapt(raw.toString("utf8").replace(/\r\n/g, "\n"), from, to, toolkit, starters)) });
  };
  for (const [from, to] of toolkit) add(from, to, from.startsWith("tools/uipro/") ? "project" : "toolkit"); // `uipro.py sync` updates its pins
  for (const [from, to] of starters) add(from, to, "project");

  const spec = [...files].filter(([to]) => to.startsWith("spec/") && READS.test(to.slice(5))).map(([to, f]) => [to.slice(5), f.data.toString("utf8")]).sort(([a], [b]) => (a < b ? -1 : 1));
  // The first line names the script that a project runs from its own copy.
  const page = dataFile(Object.fromEntries(spec)).replace(/^.*/, (line) => adapt(line, "studio/build.mjs", "blueprint/data.js", toolkit, starters));
  if (profile !== "small") files.set("blueprint/data.js", { kind: "project", data: Buffer.from(page) });

  // An agent finds a skill by a small file in its own folder. The steps stay in one place, and no symbolic link is needed.
  const skills = {}, version = (folder) => digest([...files].filter(([to]) => to.startsWith(`${HOME}/${folder}/`)).map(([to, f]) => `${to} ${digest(f.data)}\n`).join("")).slice(0, 12);
  for (const file of sources.filter((f) => /^skills\/[^/]+\/SKILL\.md$/.test(f))) {
    const name = file.split("/")[1], head = read(file).toString("utf8").replace(/\r\n/g, "\n").match(/^---\n[\s\S]*?\n---\n/)?.[0];
    if (!head) throw new Error(`${file} has no name and description`);
    skills[name] = version(`skills/${name}`);
    for (const folder of AGENTS) files.set(`${folder}/${name}/SKILL.md`, { kind: "toolkit", data: Buffer.from(`${head}\nRead \`${HOME}/${file}\` from the root of this project and follow it. Links in that file start at its own folder.\n`) });
  }
  for (const f of files.values()) f.sha256 = digest(f.data);
  return { files, skills, profile, studio: version("studio"), revision: git?.revision ?? null, changes: git?.changes ?? null };
}

/** Where each starter of templates/ goes in a project. A small setup takes only those in SMALL. */
function starterPlaces(sources, profile) {
  return new Map(sources.filter((f) => f.startsWith("templates/")).flatMap((f) => {
    const name = f.slice("templates/".length);
    if (name.startsWith("project/")) return [[f, name.slice("project/".length)]];
    if (name.startsWith("blueprint/")) return [[f, name]];
    return NOT_A_STARTER.includes(name) || name.startsWith("client/") ? [] : [[f, `spec/${name}`]];
  }).filter(([, to]) => profile !== "small" || SMALL.has(to)));
}

/**
 * What the copy inside a project can deliver: only a small setup of that same project, `init . --small`.
 * The toolkit stays exactly as the manifest records it, so nothing of it is written again. The small starters are made
 * from the copy's own templates/, whose links were already adapted to the same folder depth, so they come out as a checkout makes them.
 */
function fromCopy(profile) {
  if (profile !== "small") throw new Stop("copy", "init");
  const project = dirname(ROOT), recorded = JSON.parse(read("manifest.json")), files = new Map();
  for (const [to, f] of Object.entries(recorded.files || {})) {
    if (f.kind === "leftover" || !(to.startsWith(`${HOME}/`) || AGENTS.some((folder) => to.startsWith(`${folder}/`)))) continue;
    files.set(to, { kind: f.kind, data: readFileSync(join(project, to)), sha256: f.sha256 });
  }
  const sources = walk("templates"), own = (to) => to.slice(HOME.length + 1);
  // Links of the copy that lead into the toolkit, by their path in the copy. Links to what a project does not receive were already made online.
  const toolkit = new Map([...files.keys()].filter((to) => to.startsWith(`${HOME}/`)).map((to) => [own(to), to]));
  const starters = starterPlaces(sources, profile);
  for (const [from, to] of starters) {
    const raw = read(from), data = raw.includes(0) ? raw : Buffer.from(adapt(raw.toString("utf8").replace(/\r\n/g, "\n"), from, to, toolkit, starters));
    files.set(to, { kind: "project", data, sha256: digest(data) });
  }
  return { files, skills: recorded.skills, profile, studio: recorded.studio, revision: recorded.revision ?? null, changes: [], copy: true };
}
