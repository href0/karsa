// Tests of the command line on throwaway projects: node cli/test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { plan, target, write } from "./project.mjs";
import { HOME, MANIFEST, ROOT, TOOL, collect } from "./source.mjs";
import { plain } from "./text.mjs";

const base = realpathSync(mkdtempSync(join(tmpdir(), "cli test ")));
let count = 0;
const fresh = (name = `project ${++count}`) => join(base, name);
const run = (checkout, ...args) => { const r = spawnSync(process.execPath, [join(checkout, "cli"), ...args], { encoding: "utf8", cwd: base }); return { code: r.status, out: r.stdout, err: r.stderr, all: r.stdout + r.stderr }; };
const cli = (...args) => run(ROOT, ...args);
const put = (root, path, text) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); };
const get = (root, path) => readFileSync(join(root, path), "utf8");
const walk = (root, path = "") => (existsSync(join(root, path)) ? readdirSync(join(root, path), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? [`${path}${e.name}/`, ...walk(root, `${path}${e.name}/`)] : [`${path}${e.name}`])) : []);
/** Every path with its content and time, so that even a rewrite with the same bytes shows. */
const snapshot = (root) => Object.fromEntries(walk(root).map((p) => { const s = lstatSync(join(root, p)); return [p, s.isSymbolicLink() ? `link ${readlinkSync(join(root, p))}` : s.isFile() ? `${s.mtimeMs} ${readFileSync(join(root, p), "base64")}` : "folder"]; }));
const ready = () => { const root = fresh(); assert.equal(cli("init", root).code, 0); return root; };
/** The command stops with this code, and nothing changes in any of the folders. */
const refuses = (root, code, says, others = []) => {
  const before = [root, ...others].map(snapshot), dry = cli("init", root, "--dry-run"), real = cli("init", root);
  assert.deepEqual([dry.code, real.code], [code, code], real.all);
  assert.match(real.err, says);
  assert.deepEqual([root, ...others].map(snapshot), before, "a refused run changed something");
};

const tests = {
  "a dry run shows every path and writes nothing"() {
    const root = fresh(), dry = cli("init", root, "--dry-run");
    assert.equal(dry.code, 0);
    assert.equal(existsSync(root), false);
    const planned = [...dry.out.matchAll(/^ {2}create {4}(.+)$/gm)].map((m) => m[1]).sort();
    assert.equal(cli("init", root).code, 0);
    assert.deepEqual(planned, walk(root).filter((p) => !p.endsWith("/")).sort());
  },

  "a second run changes nothing, not even a file time"() {
    const root = ready(), before = snapshot(root), again = cli("init", root);
    assert.equal(again.code, 0);
    assert.match(again.out, /Nothing to do/);
    assert.deepEqual(snapshot(root), before);
  },

  "files of the project are kept, and removed ones stay away"() {
    const root = ready();
    put(root, "spec/PRD.md", "# My shop\n"); put(root, "AGENTS.md", "mine\n"); rmSync(join(root, "spec/ARCHITECTURE.md")); put(root, "notes.txt", "x");
    const before = snapshot(root), again = cli("init", root);
    assert.equal(again.code, 0);
    assert.match(again.out, /keep {6}spec\/PRD\.md/); assert.match(again.out, /keep {6}spec\/ARCHITECTURE\.md/);
    assert.deepEqual(snapshot(root), before);
  },

  "a changed toolkit file stops the run, also when another file is missing"() {
    const root = ready(), file = `${HOME}/rules/README.md`, original = get(root, file);
    put(root, file, `${original}\nOur own rule\n`); rmSync(join(root, HOME, "studio/icons.js"));
    refuses(root, 1, /conflict {2}karsa\/rules\/README\.md {2}· was changed since the setup/);
    rmSync(join(root, file));
    assert.equal(cli("init", root).code, 0);
    assert.equal(get(root, file), original);
    assert.ok(existsSync(join(root, HOME, "studio/icons.js")));
  },

  "an existing project keeps its files and hears what to add"() {
    const root = fresh(), own = { "AGENTS.md": "# Ours\n", "CLAUDE.md": "Ours too\n", "spec/PRD.md": "# Old plan\n", "package.json": "{}\n", ".claude/skills/deploy/SKILL.md": "ours\n" };
    for (const [path, text] of Object.entries(own)) put(root, path, text);
    const first = cli("init", root);
    assert.equal(first.code, 0, first.all);
    for (const [path, text] of Object.entries(own)) assert.equal(get(root, path), text);
    assert.match(first.out, /Your AGENTS\.md was not changed[^]*Read karsa\/README\.md[^]*Your CLAUDE\.md was not changed[^]*@AGENTS\.md/);
    assert.equal(existsSync(join(root, "blueprint/data.js")), false, "page data of the starter files does not fit an existing specification");
    assert.match(first.out, /1\. Run node karsa\/studio\/build\.mjs \./);
    put(root, "AGENTS.md", `# Ours\n${plain.hintLine}\n`); put(root, "CLAUDE.md", "@AGENTS.md\n");
    assert.doesNotMatch(cli("init", root).out, /was not changed/);
  },

  "something else in the way stops the run before anything is written"() {
    const taken = fresh(); put(taken, `${HOME}/studio/studio.js`, "other\n");
    refuses(taken, 1, /studio\.js {2}· exists already, with other content/);
    const folder = fresh(); mkdirSync(join(folder, HOME, "LICENSE"), { recursive: true });
    refuses(folder, 1, /LICENSE {2}· is a folder/);
    const file = fresh(); put(file, "blueprint", "a file\n");
    refuses(file, 1, /blueprint\/index\.html {2}· has a file or a broken link/);
  },

  "no link leads a write out of the project"() {
    const outside = fresh("outside"); put(outside, "keep.txt", "safe"); put(outside, "studio.js", "safe");
    for (const path of ["spec", "blueprint", HOME, ".claude", ".agents/skills", `${HOME}/studio`]) {
      const root = fresh(); mkdirSync(dirname(join(root, path)), { recursive: true }); symlinkSync(outside, join(root, path));
      refuses(root, 1, /leads outside the project through a link/, [outside]);
    }
    const up = fresh(); mkdirSync(up); symlinkSync("..", join(up, "spec")); refuses(up, 1, /leads outside/);
    const broken = fresh(); mkdirSync(broken); symlinkSync(join(outside, "absent"), join(broken, "spec")); refuses(broken, 1, /broken link/, [outside]);
    const file = fresh(); mkdirSync(join(file, HOME, "studio"), { recursive: true }); symlinkSync(join(outside, "studio.js"), join(file, HOME, "studio/studio.js")); refuses(file, 1, /is not a regular file/, [outside]);
    // A linked file of the project is left alone, also when its target does not exist yet.
    const own = fresh(); mkdirSync(own); symlinkSync(join(outside, "absent.md"), join(own, "AGENTS.md"));
    const before = snapshot(outside); assert.equal(cli("init", own).code, 0); assert.deepEqual(snapshot(outside), before);
    // A link planted after the setup, on an update.
    const later = ready(); renameSync(join(later, HOME), join(outside, "moved")); symlinkSync(join(outside, "moved"), join(later, HOME)); refuses(later, 1, /leads outside/, [outside]);
  },

  "a link inside the project is fine"() {
    const root = fresh(); mkdirSync(join(root, ".agents/skills"), { recursive: true }); mkdirSync(join(root, ".claude")); symlinkSync("../.agents/skills", join(root, ".claude/skills")); put(root, "AGENTS.md", plain.hintLine); symlinkSync("AGENTS.md", join(root, "CLAUDE.md"));
    const first = cli("init", root);
    assert.equal(first.code, 0, first.all); assert.doesNotMatch(first.out, /was not changed/);
    assert.ok(lstatSync(join(root, ".claude/skills")).isSymbolicLink());
    const before = snapshot(root); assert.equal(cli("init", root).code, 0); assert.deepEqual(snapshot(root), before);
    const linked = fresh(); symlinkSync(root, linked); assert.match(cli("init", linked).out, /Nothing to do/);
  },

  "a file that appears after the plan is not overwritten"() {
    for (const [path, change] of [["AGENTS.md", (root) => put(root, "AGENTS.md", "mine")], ["spec", (root) => symlinkSync(base, join(root, "spec"))]]) {
      const root = target(fresh()), steps = plan(root, collect()); mkdirSync(root); change(root);
      assert.throws(() => write(root, steps), (e) => e.code === "changed" && e.written >= 0);
      if (path === "AGENTS.md") { assert.equal(get(root, path), "mine"); assert.equal(cli("init", root).code, 0, "an interrupted run can be repeated"); assert.equal(get(root, path), "mine"); }
    }
    const root = ready(), file = `${HOME}/LICENSE`, source = collect(); source.files.get(file).sha256 = "0".repeat(64);
    const steps = plan(root, source); assert.equal(steps.find((s) => s.path === file).action, "update"); put(root, file, "edited in between");
    assert.throws(() => write(root, steps), { code: "changed" }); assert.equal(get(root, file), "edited in between");
    assert.deepEqual(walk(root).filter((p) => p.endsWith("-tmp")), []);
  },

  "a run that is cut off leaves whole files and can be repeated"() {
    const whole = snapshot(ready()), bytes = (s) => s.split(" ").at(-1);
    const root = target(fresh()), source = collect(), steps = plan(root, source), real = steps[40].item;
    // The process dies while file 41 is being written: a part of it lies next to its place.
    steps[40] = { ...steps[40], item: { get data() { throw new Error("cut"); } } };
    assert.throws(() => write(root, steps), { message: "cut", written: 40 });
    writeFileSync(`${steps[40].file}.${HOME}-tmp`, real.data.subarray(0, 5));
    for (const [path, now] of Object.entries(snapshot(root))) if (!path.endsWith("-tmp")) assert.equal(bytes(now), bytes(whole[path]), path);
    assert.equal(cli("init", root).code, 0);
    assert.deepEqual(walk(root).filter((p) => p !== "blueprint/data.js"), Object.keys(whole).filter((p) => p !== "blueprint/data.js"));
  },

  "uncommitted files are named, ignored ones stay out and a copy without Git says so"() {
    const copy = join(base, "git checkout"), git = (...args) => assert.equal(spawnSync("git", ["-C", copy, "-c", "user.name=t", "-c", "user.email=t@example.invalid", ...args]).status, 0, args.join(" "));
    for (const path of ["LICENSE", "cli", "docs", "licenses", "rules", "scripts", "skills", "studio", "templates", "tools", ".gitignore"]) cpSync(join(ROOT, path), join(copy, path), { recursive: true, filter: (f) => !/node_modules|trials|ui-ux-pro-max$/.test(f) });
    const setup = () => {
      const root = fresh(), dry = run(copy, "init", root, "--dry-run"); assert.equal(existsSync(root), false);
      const real = run(copy, "init", root); assert.deepEqual([dry.code, real.code], [0, 0], real.all);
      const named = (r) => [...r.out.matchAll(/^ {2}uncommitted {2}(.+)$/gm)].map((m) => m[1]); assert.deepEqual(named(dry), named(real));
      return { root, out: real.out, named: named(real), revision: JSON.parse(get(root, MANIFEST)).revision };
    };
    let r = setup(); assert.equal(r.revision, null); assert.ok(r.out.includes(plain.noHistory));
    git("init", "-q"); git("add", "-A"); git("commit", "-qm", "x");
    put(copy, "notes.txt", "outside the copied folders"); r = setup(); assert.match(r.revision, /^[0-9a-f]{40}$/); assert.deepEqual(r.named, []); assert.ok(!r.out.includes(plain.noHistory));

    // Ignored by a file of the repository, by a personal list and by a list of this clone.
    put(copy, "rules/.gitignore", "own.log\n"); git("add", "-A"); git("commit", "-qm", "y");
    put(copy, "rules/own.log", "private"); put(copy, "personal ignore", "*.secret\n"); git("config", "core.excludesFile", join(copy, "personal ignore")); put(copy, "skills/karsa-mock/key.secret", "private"); put(copy, ".git/info/exclude", "*.pem\n"); put(copy, "studio/key.pem", "private");
    r = setup(); assert.match(r.revision, /^[0-9a-f]{40}$/); assert.deepEqual(walk(r.root).filter((p) => /own\.log|\.secret|\.pem/.test(p)), []);

    symlinkSync("own.log", join(copy, "rules/link.pem")); assert.equal(run(copy, "init", fresh(), "--dry-run").code, 0, "an ignored link is not copied and stops nothing"); rmSync(join(copy, "rules/link.pem"));

    // Git is there but does not answer. Nothing would tell the ignored files apart.
    for (const env of [{ GIT_TEST_ASSUME_DIFFERENT_OWNER: "1" }, { PATH: base }]) for (const extra of [[], ["--dry-run"]]) {
      const root = fresh(), stopped = spawnSync(process.execPath, [join(copy, "cli"), "init", root, ...extra], { encoding: "utf8", env: { ...process.env, ...env } });
      assert.equal(stopped.status, 2, stopped.stdout); assert.match(stopped.stderr, env.PATH ? /Git cannot read it[^]*ENOENT/ : /Git cannot read it[^]*dubious ownership/); assert.equal(existsSync(root), false);
    }
    const pointer = join(copy, ".git"); renameSync(pointer, join(base, "aside")); writeFileSync(pointer, "gitdir: /nowhere\n"); assert.equal(run(copy, "init", fresh()).code, 2); rmSync(pointer); renameSync(join(base, "aside"), pointer);

    // New and changed files are used and named, even when a setting hides new ones.
    git("config", "status.showUntrackedFiles", "no"); put(copy, "rules/draft.md", "new\n"); put(copy, "skills/karsa-new/SKILL.md", get(copy, "skills/karsa-mock/SKILL.md").replace("karsa-mock", "karsa-new")); put(copy, "LICENSE", `${get(copy, "LICENSE")}\n`);
    r = setup(); assert.match(r.revision, /^[0-9a-f]{40}-dirty$/); assert.deepEqual(r.named, ["LICENSE", "rules/draft.md", "skills/karsa-new/SKILL.md"]); assert.ok(existsSync(join(r.root, ".claude/skills/karsa-new/SKILL.md")));
    assert.ok(r.out.indexOf("uncommitted") < r.out.indexOf("  create  "));

    // The history of a surrounding project says nothing about an archive that was unpacked in it.
    rmSync(join(copy, "studio/key.pem")); const outer = fresh(); mkdirSync(outer); spawnSync("git", ["init", "-q", outer]); renameSync(join(copy, ".git"), join(base, "old history")); renameSync(copy, join(outer, "archive"));
    const inner = run(join(outer, "archive"), "init", fresh()); assert.equal(inner.code, 0); assert.ok(inner.out.includes(plain.noHistory));
  },

  "text that only looks like a starter prompt does not count"() {
    const root = ready(), prompt = /<[^<>\n]+>/g, spec = readdirSync(join(root, "spec")).filter((f) => /\.(md|yaml)$/.test(f));
    for (const f of spec) for (const code of get(ROOT, `templates/${f}`).match(/^```[\s\S]*?^```|`[^`\n]+`/gm) || []) assert.doesNotMatch(code, prompt, `templates/${f} has a prompt in code, which check cannot see`);
    for (const f of spec) for (const [tag] of get(ROOT, `templates/${f}`).matchAll(prompt)) assert.doesNotMatch(tag, /^<(a|abbr|b|br|code|dd|del|details|div|dl|dt|em|hr|i|img|ins|kbd|li|mark|ol|p|pre|q|s|samp|small|span|strong|sub|summary|sup|table|td|th|tr|u|ul|var)>$/i, `templates/${f} has a prompt that is also an HTML tag`);
    for (const f of spec) put(root, `spec/${f}`, get(root, `spec/${f}`).replace(prompt, "a real answer"));
    assert.match(cli("check", root).out, /Starter prompts: in order/);
    put(root, "spec/DOMAIN.md", `${get(root, "spec/DOMAIN.md")}\n<code>BOOKED</code>, \`/orders/<name>\` and \`\`a \` <role>\`\`\n\n\`\`\`text\n/orders/<name>\n\`\`\`\n\n~~~\n<role>\n~~~\n`);
    assert.match(cli("check", root).out, /Starter prompts: in order/);
    const lines = get(root, "spec/DOMAIN.md").split("\n").length; put(root, "spec/DOMAIN.md", `${get(root, "spec/DOMAIN.md")}\\\`<role>\n`);
    assert.ok(cli("check", root).out.includes(`spec/DOMAIN.md has 1 left, the first is <role> in line ${lines}\n`));
  },

  "another checkout updates untouched files, adds new skills and reports old ones"() {
    const next = join(base, "next checkout");
    for (const path of ["LICENSE", "cli", "docs", "licenses", "rules", "scripts", "skills", "studio", "templates", "tools"]) cpSync(join(ROOT, path), join(next, path), { recursive: true, filter: (f) => !/node_modules|trials|ui-ux-pro-max$/.test(f) });
    const root = ready(), skill = (name) => `skills/${TOOL.prefix}-${name}/SKILL.md`, old = JSON.parse(get(root, MANIFEST));
    put(next, skill("oracle"), get(next, skill("oracle")).replace("## Role", "## Role today"));
    put(next, skill("mirana"), get(next, skill("oracle")).replaceAll("oracle", "mirana")); rmSync(join(next, dirname(skill("mock"))), { recursive: true });
    put(next, "templates/PRD.md", "# A new starter\n"); put(root, "spec/PRD.md", "# Mine\n"); const tests = get(root, "spec/TESTS.md");
    const result = run(next, "init", root), now = JSON.parse(get(root, MANIFEST));
    assert.equal(result.code, 0, result.all);
    assert.match(get(root, `${HOME}/${skill("oracle")}`), /Role today/);
    for (const folder of [".claude", ".agents"]) assert.match(get(root, `${folder}/${skill("mirana")}`), new RegExp(`name: ${TOOL.prefix}-mirana[^]*${HOME}/skills/${TOOL.prefix}-mirana/SKILL\\.md`));
    assert.deepEqual([get(root, "spec/PRD.md"), get(root, "spec/TESTS.md")], ["# Mine\n", tests]);
    assert.match(result.out, new RegExp(`leftover {2}${HOME}/${skill("mock")}`)); assert.ok(existsSync(join(root, HOME, skill("mock"))));
    assert.notEqual(now.skills[`${TOOL.prefix}-oracle`], old.skills[`${TOOL.prefix}-oracle`]); assert.equal(now.skills[`${TOOL.prefix}-audit`], old.skills[`${TOOL.prefix}-audit`]); assert.equal(now.studio, old.studio);
    assert.equal(now.revision, null, "a checkout without history has no revision");
    assert.match(cli("check", root).out, /Setup: version/);

    // A new name moves the folder, because the name is stored once.
    put(next, "studio/text.js", get(next, "studio/text.js").replace('name: "Karsa", prefix: "karsa"', 'name: "Other", prefix: "other"'));
    for (const d of readdirSync(join(next, "skills"))) if (d.startsWith("karsa-")) { renameSync(join(next, "skills", d), join(next, "skills", d.replace("karsa-", "other-"))); const f = `skills/${d.replace("karsa-", "other-")}/SKILL.md`; put(next, f, get(next, f).replaceAll("karsa-", "other-")); }
    const renamed = fresh(), other = run(next, "init", renamed); assert.equal(other.code, 0, other.all);
    assert.ok(existsSync(join(renamed, "other/studio/build.mjs")) && existsSync(join(renamed, ".claude/skills/other-oracle/SKILL.md")) && !existsSync(join(renamed, "karsa")));
    assert.equal(spawnSync(process.execPath, ["other/studio/build.mjs", "."], { cwd: renamed }).status, 0);
  },

  "a damaged or foreign manifest stops the run"() {
    const good = JSON.parse(get(ready(), MANIFEST)), entry = { kind: "toolkit", sha256: "0".repeat(64) };
    for (const [text, says] of [["{", /cannot be read/], ["[]", /cannot be read/], [JSON.stringify({ ...good, format: 2 }), /newer version/], ...["../x", "/etc/x", "a/../../x", "a\\b", "", "a//b"].map((path) => [JSON.stringify({ ...good, files: { [path]: entry } }), /cannot be read/])]) {
      const root = fresh(); put(root, MANIFEST, text); refuses(root, 2, says); assert.equal(cli("check", root).code, 2);
    }
    const root = ready(); rmSync(join(root, MANIFEST)); assert.equal(cli("init", root).code, 0, "a lost manifest is written again");
    assert.deepEqual(JSON.parse(get(root, MANIFEST)), good);
  },

  "line endings changed by Git are no edit"() {
    const root = ready();
    for (const path of walk(root).filter((p) => /\.(md|mjs|js|json|yaml|css|html)$/.test(p) && p !== MANIFEST)) put(root, path, get(root, path).replace(/\n/g, "\r\n"));
    const before = snapshot(root); assert.equal(cli("init", root).code, 0); assert.deepEqual(snapshot(root), before); assert.equal(cli("check", root).code, 3);
  },

  "the setup works on its own and every path in it leads somewhere"() {
    const root = ready(), { files, skills } = collect(), project = (...args) => spawnSync(process.execPath, args, { cwd: root, encoding: "utf8" });
    assert.deepEqual(Object.keys(skills), readdirSync(join(ROOT, "skills")).filter((d) => d.startsWith(`${TOOL.prefix}-`)).sort());
    const page = get(root, "blueprint/data.js"); assert.equal(project(`${HOME}/studio/build.mjs`, ".").status, 0); assert.equal(get(root, "blueprint/data.js"), page, "init and the build write different page data");
    for (const [path, { data }] of files) {
      if (data.includes(0)) continue;
      const text = data.toString("utf8"), here = dirname(join(root, path));
      if (path.endsWith(".md")) for (const [, link] of text.matchAll(/\]\(([^)\s#]+)[^)]*\)/g)) assert.ok(link.includes("://") || /^<|COMPONENTS\.md$/.test(link) || existsSync(join(here, link)), `${path} links to ${link}`);
      if (path === "blueprint/index.html") for (const [, src] of text.matchAll(/(?:src|href)="([^"]+)"/g)) assert.ok(existsSync(join(here, src)), `${path} loads ${src}`);
      for (const [, script] of text.matchAll(/(?:node|python3(?: -B)?|--prefix) ((?:[\w.-]+\/)+[\w.-]+)/g)) if (!/ui-ux-pro-max|^scripts\/check\.py$/.test(script)) assert.ok(existsSync(join(root, script)), `${path} runs ${script}`);
    }
    for (const notice of ["LICENSE", "studio/LICENSE", "studio/icons-license.txt", "studio/fonts/geist-license.txt", "templates/LICENSE", "licenses/ui-ux-pro-max-MIT.txt"]) assert.equal(get(root, `${HOME}/${notice}`), get(ROOT, notice));
  },

  "check tells a damaged setup from an unfinished specification"() {
    const root = ready(), pack = join(root, HOME, "tools/contract/node_modules");
    let r = cli("check", root); assert.equal(r.code, 3, r.all); assert.match(r.out, /not run, install the packages first/);
    symlinkSync(join(ROOT, "tools/contract/node_modules"), pack);
    r = cli("check", root); assert.equal(r.code, 3, r.all); assert.match(r.out, /Links between IDs: not filled in yet[^]*still a starter prompt[^]*API contract: in order/);
    put(root, "spec/TRACEABILITY.md", "# Traceability\n\n| Requirement | Business rule | Screen | Operation | Test |\n|---|---|---|---|---|\n| REQ-01 | BR-01 | SCR-01 | getHealth | TC-01, TC-02 |\n");
    assert.match(cli("check", root).out, /data\.js is out of date/);
    assert.equal(spawnSync(process.execPath, [`${HOME}/studio/build.mjs`, "."], { cwd: root }).status, 0);
    r = cli("check", root); assert.equal(r.code, 3, "prompts are left"); assert.match(r.out, /spec\/PRD\.md has \d+ left, the first is <Product> in line 1\n/); assert.doesNotMatch(r.out, /TRACEABILITY\.md has/);
    for (const f of readdirSync(join(root, "spec")).filter((f) => /\.(md|yaml)$/.test(f))) put(root, `spec/${f}`, get(root, `spec/${f}`).replace(/<[^<>\n]+>/g, "a real answer<br>"));
    assert.equal(spawnSync(process.execPath, [`${HOME}/studio/build.mjs`, "."], { cwd: root }).status, 0);
    const before = snapshot(root); r = cli("check", root); assert.equal(r.code, 0, r.all); assert.deepEqual(snapshot(root), before, "check wrote something");
    put(root, `${HOME}/studio/spec.js`, "broken"); rmSync(join(root, `.claude/skills/${TOOL.prefix}-oracle/SKILL.md`));
    r = cli("check", root); assert.equal(r.code, 1); assert.match(r.err, /SKILL\.md {2}· is missing[^]*spec\.js {2}· was changed/);
    assert.equal(cli("check", fresh()).code, 2);
  },

  "wrong arguments and places are refused"() {
    const file = fresh(); writeFileSync(file, "x");
    for (const args of [[], ["init"], ["init", "a", "b"], ["check", "a", "--dry-run"], ["remove", "a"], ["init", "a", "--force"], ["init", file], ["init", join(file, "below")], ["init", ROOT], ["init", join(ROOT, "examples/new")]]) assert.equal(cli(...args).code, 2, args.join(" "));
    const around = fresh(); mkdirSync(around); cpSync(join(ROOT, "cli"), join(around, HOME, "cli"), { recursive: true }); cpSync(join(ROOT, "studio"), join(around, HOME, "studio"), { recursive: true });
    const r = run(join(around, HOME), "init", around); assert.equal(r.code, 2); assert.match(r.err, /Move the checkout elsewhere/);
    for (const flag of ["--help", "--version"]) assert.equal(cli(flag).code, 0);
    assert.equal(cli("init", fresh(), "--plain").code, 0);
  },

  "the name is not written into the code"() {
    for (const f of readdirSync(join(ROOT, "cli")).filter((f) => f.endsWith(".mjs") && f !== "test.mjs")) assert.doesNotMatch(get(ROOT, `cli/${f}`).replace("https://github.com/href0/karsa", ""), /karsa/i, `cli/${f}`);
    assert.ok(get(ROOT, "README.md").includes(`**${JSON.parse(get(ROOT, "cli/package.json")).version} · `), "README.md and cli/package.json name different versions");
  },
};

let failed = 0;
try {
  for (const [name, test] of Object.entries(tests)) try { test(); } catch (e) { failed++; console.error(`failed · ${name}\n${e.stack}`); }
} finally { rmSync(base, { recursive: true, force: true }); }
if (failed) process.exitCode = 1;
else console.log(`Command line: ${Object.keys(tests).length} groups of cases passed`);
