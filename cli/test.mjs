// Tests of the command line on throwaway projects: node cli/test.mjs
import { once } from "node:events";
import { createServer } from "node:net";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { devNull, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { plan, planRemoval, remove, target, write } from "./project.mjs";
import { HOME, MANIFEST, ROOT, TOOL, collect } from "./source.mjs";
import { plain } from "./text.mjs";

const base = realpathSync(mkdtempSync(join(tmpdir(), "cli test ")));
let count = 0;
const fresh = (name = `project ${++count}`) => join(base, name);
const run = (checkout, ...args) => { const r = spawnSync(process.execPath, [join(checkout, "cli"), ...args, ...(args[0] === "init" ? ["--no-upstream"] : [])], { encoding: "utf8", cwd: base }); return { code: r.status, out: r.stdout, err: r.stderr, all: r.stdout + r.stderr }; };
const cli = (...args) => run(ROOT, ...args);
const put = (root, path, text) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); };
const get = (root, path) => readFileSync(join(root, path), "utf8");
const walk = (root, path = "") => (existsSync(join(root, path)) ? readdirSync(join(root, path), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? [`${path}${e.name}/`, ...walk(root, `${path}${e.name}/`)] : [`${path}${e.name}`])) : []);
/** Every path with its content and time, so that even a rewrite with the same bytes shows. */
const snapshot = (root) => Object.fromEntries(walk(root).map((p) => { const s = lstatSync(join(root, p)); return [p, s.isSymbolicLink() ? `link ${readlinkSync(join(root, p))}` : s.isFile() ? `${s.mtimeMs} ${readFileSync(join(root, p), "base64")}` : "folder"]; }));
/** Relative links in the Markdown of spec/ that lead to no file. */
const broken = (root) => readdirSync(join(root, "spec")).filter((f) => f.endsWith(".md")).flatMap((f) => [...get(root, `spec/${f}`).matchAll(/\]\(([^)#\s]+)[^)]*\)/g)].map((m) => m[1]).filter((to) => !/^[a-z]+:/i.test(to) && !existsSync(join(root, "spec", to))).map((to) => `spec/${f} → ${to}`));
const ready = () => { const root = fresh(); assert.equal(cli("init", root).code, 0); return root; };
/** The command stops with this code, and nothing changes in any of the folders. */
const refuses = (root, code, says, others = [], command = "init") => {
  const before = [root, ...others].map(snapshot), dry = cli(command, root, "--dry-run"), real = cli(command, root);
  assert.deepEqual([dry.code, real.code], [code, code], real.all);
  assert.match(real.err, says);
  assert.deepEqual([root, ...others].map(snapshot), before, "a refused run changed something");
};

const tests = {
  async "full check from an initialized copy owns its mock and detects lost conflicts"() {
    const root = ready(), file = "spec/provider-cases.json", mock = "blueprint/mock.js";
    const build = () => assert.equal(spawnSync(process.execPath, [HOME + "/studio/build.mjs", "."], { cwd: root }).status, 0);
    async function check(code, pattern, interrupt = false) {
      const before = snapshot(root);
      const child = spawn(process.execPath, [HOME + "/cli", "check", ".", "--plain", "--full"], { cwd: root, timeout: 45000 });
      let out = "", err = "", port;
      child.stderr.on("data", data => err += data);
      child.stdout.on("data", data => {
        out += data;
        if (!port && out.includes("PASS Mock listening") && out.endsWith("\n")) {
          port = Number(out.match(/127\.0\.0\.1:(\d+)/)[1]);
          if (interrupt) child.kill("SIGINT");
        }
      });
      const [status] = await once(child, "close");
      assert.equal(status, code, out + err);
      assert.match(out, pattern);
      assert.match(out, /NOT TESTED Browser, real provider and journeys/);
      assert.deepEqual(snapshot(root), before, "full check changed files");
      if (port) {
        const probe = createServer();
        probe.listen(port, "127.0.0.1");
        await once(probe, "listening");
        probe.close();
      } else assert.match(out, /NOT TESTED (Mock|Provider)/);
      return port;
    }
    await check(3, /install the packages first/);
    symlinkSync(join(ROOT, "tools/contract/node_modules"), join(root, HOME, "tools/contract/node_modules"));
    await check(3, /FAIL Structure/);
    put(root, "spec/TRACEABILITY.md", "# Traceability\n\n| Requirement | Business rule | Screen | Operation | Test |\n|---|---|---|---|---|\n| REQ-01 | BR-01 | SCR-01 | listItems, takeItem | TC-01, TC-02 |\n");
    for (const f of readdirSync(join(root, "spec")).filter(f => /\.(md|yaml)$/.test(f))) put(root, "spec/" + f, get(root, "spec/" + f).replace(/<[^<>\n]+>/g, "a real answer<br>"));
    put(root, "AGENTS.md", "# Ours\n");
    build();
    await check(3, /missing spec\/provider-cases.json/);

    const slot = { id: "1", name: "Slot", taken_by: null };
    const suite = {
      reset: "/test/reset", identities: { A: { "X-Demo-Role": "A" }, B: { "X-Demo-Role": "B" } },
      seeds: { free: { items: [slot] } }, path: { id: "1" }, read: { list: { call: "listItems", as: "A" } },
      cases: ["A", "B"].map((owner, i) => ({
        id: "TC-0" + (i + 1), name: owner + " first", seed: "free",
        steps: [owner, owner, owner === "A" ? "B" : "A"].map(as => ({
          call: "takeItem", as, stored: { list: { items: [{ ...slot, taken_by: owner }] } },
          ...(as === owner ? { status: 200, match: { taken_by: owner } } : { status: 409, code: "TAKEN" }),
        })),
      })),
    };
    const guard = 'if (item.taken_by && item.taken_by !== role) return { status: 409, body: { code: "TAKEN" } };';
    const source = `const seed = () => ({ items: [] });
      function api(db, { method, role }) {
        if (method === "GET") return { status: 200, body: db };
        const item = db.items[0];
        ${guard}
        item.taken_by = role;
        return { status: 200, body: item };
      }`;
    put(root, file, JSON.stringify(suite));
    put(root, mock, source);
    build();
    assert.equal(cli("check", root).code, 0);
    const good = () => check(0, /PASS Structure[^]*PASS Provider cases · 2 passed/);
    const ports = await Promise.all([good(), good()]);
    assert.notEqual(ports[0], ports[1]);

    put(root, mock, source.replace(guard, ""));
    const ordinary = cli("check", root);
    assert.equal(ordinary.code, 0, ordinary.all);
    assert.match(ordinary.out, /Not run or not looked at/);
    await check(3, /TC-01 step 3: .*status 200 .*expected 409 TAKEN[^]*TC-02 step 3: .*status 200 .*expected 409 TAKEN/);
    put(root, mock, 'const seed = () => ({ items: [] }), api = null;');
    await check(3, /FAIL Mock startup/);
    put(root, mock, source);
    put(root, file, JSON.stringify({ ...suite, seeds: { free: null } }));
    build();
    await check(3, /FAIL Provider execution/);
    put(root, file, JSON.stringify(suite));
    build();
    put(root, mock, source.replace(guard, "for (;;) {}"));
    await check(3, /interrupted by SIGINT/, true);
    await check(3, /timed out/);
    put(root, "spec/openapi.yaml", "openapi: invalid");
    await check(3, /API contract[^]*FAIL Structure/);
  },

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
    // This copy has no examples/. A link to a file that the project does not receive is read online, never left dead.
    const dead = walk(r.root).filter((p) => p.endsWith(".md")).flatMap((p) => [...get(r.root, p).matchAll(/\]\(([^)\s#?]+)[^)\s]*\)/g)].map((m) => m[1]).filter((t) => !/^([a-z]+:|\/)/i.test(t) && !existsSync(join(r.root, dirname(p), t))).map((t) => `${p} -> ${t}`));
    assert.deepEqual(dead, []); assert.ok(get(r.root, `${HOME}/templates/COMPONENTS.md`).includes("https://github.com/href0/karsa/blob/main/examples/raka-pos/COMPONENTS.md"));
    git("init", "-q"); git("add", "-A"); git("commit", "-qm", "x");
    put(copy, "notes.txt", "outside the copied folders"); r = setup(); assert.match(r.revision, /^[0-9a-f]{40}$/); assert.deepEqual(r.named, []); assert.ok(!r.out.includes(plain.noHistory));

    // Ignored by a file of the repository, by a personal list and by a list of this clone.
    put(copy, "rules/.gitignore", "own.log\n"); git("add", "-A"); git("commit", "-qm", "y");
    put(copy, "rules/own.log", "private"); put(copy, "personal ignore", "*.secret\n"); git("config", "core.excludesFile", join(copy, "personal ignore")); put(copy, "skills/karsa-mock/key.secret", "private"); put(copy, ".git/info/exclude", "*.pem\n"); put(copy, "studio/key.pem", "private");
    r = setup(); assert.match(r.revision, /^[0-9a-f]{40}$/); assert.deepEqual(walk(r.root).filter((p) => /own\.log|\.secret|\.pem/.test(p)), []);

    symlinkSync("own.log", join(copy, "rules/link.pem")); assert.equal(run(copy, "init", fresh(), "--dry-run").code, 0, "an ignored link is not copied and stops nothing"); rmSync(join(copy, "rules/link.pem"));

    // Git is there but does not answer. Nothing would tell the ignored files apart. A setting such as safe.directory=* on a build server must not hide that.
    for (const env of [{ GIT_TEST_ASSUME_DIFFERENT_OWNER: "1", GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: devNull }, { PATH: base }]) for (const extra of [[], ["--dry-run"]]) {
      const root = fresh(), stopped = spawnSync(process.execPath, [join(copy, "cli"), "init", root, "--no-upstream", ...extra], { encoding: "utf8", env: { ...process.env, ...env } });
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
    put(root, "AGENTS.md", "# Ours\n");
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
    for (const notice of ["LICENSE", "studio/LICENSE", "studio/icons-license.txt", "studio/fonts/geist-license.txt", "studio/fonts/atkinson-hyperlegible-next-license.txt", "studio/fonts/plus-jakarta-sans-license.txt", "studio/fonts/literata-license.txt", "templates/LICENSE", "licenses/ui-ux-pro-max-MIT.txt"]) assert.equal(get(root, `${HOME}/${notice}`), get(ROOT, notice));
  },

  "assistant profiles resolve in managed setup without extra native entries"() {
    const root = ready(), base = `${HOME}/skills/karsa-assistant`, index = get(root, `${base}/ROLES.md`);
    const manifest = JSON.parse(get(root, MANIFEST));
    assert.equal(Object.keys(manifest.skills).length, 17);
    for (const role of ["rubick", "morphling", "elder-titan", "tinker", "bane", "arc-warden", "weaver", "dark-seer"]) {
      const path = `${base}/roles/${role}.md`;
      assert.ok(existsSync(join(root, path)), path);
      assert.ok(index.includes(`roles/${role}.md`));
      for (const dir of [".agents/skills", ".claude/skills"]) assert.ok(!existsSync(join(root, dir, `karsa-${role}`)));
    }
    for (const dir of [".agents/skills", ".claude/skills"]) {
      for (const name of ["assistant", "oracle", "invoker"])
        assert.ok(get(root, `${dir}/karsa-${name}/SKILL.md`).includes(`${HOME}/skills/karsa-${name}/SKILL.md`));
    }
    assert.ok(get(root, "AGENTS.md").includes(`${base}/SKILL.md`));
    assert.ok(get(root, "AGENTS.md").includes(`${base}/ROLES.md`));
    for (const folder of ["spec", "blueprint"]) for (const file of walk(join(root, folder)).filter(f => !f.endsWith("/"))) {
      assert.doesNotMatch(get(root, `${folder}/${file}`), /\b(?:Lereng|Raka)\b/i);
    }
  },

  "check tells a damaged setup from an unfinished specification"() {
    const root = ready(), pack = join(root, HOME, "tools/contract/node_modules");
    let r = cli("check", root); assert.equal(r.code, 3, r.all); assert.match(r.out, /not run, install the packages first/);
    symlinkSync(join(ROOT, "tools/contract/node_modules"), pack);
    r = cli("check", root); assert.equal(r.code, 3, r.all); assert.match(r.out, /Links between IDs: not filled in yet[^]*still a starter prompt[^]*API contract: in order/);
    put(root, "spec/TRACEABILITY.md", "# Traceability\n\n| Requirement | Business rule | Screen | Operation | Test |\n|---|---|---|---|---|\n| REQ-01 | BR-01 | SCR-01 | listItems, takeItem | TC-01, TC-02 |\n");
    assert.match(cli("check", root).out, /data\.js is out of date/);
    assert.equal(spawnSync(process.execPath, [`${HOME}/studio/build.mjs`, "."], { cwd: root }).status, 0);
    r = cli("check", root); assert.equal(r.code, 3, "prompts are left"); assert.match(r.out, /spec\/PRD\.md has \d+ left, the first is <Product> in line 1\n/); assert.doesNotMatch(r.out, /TRACEABILITY\.md has/);
    for (const f of readdirSync(join(root, "spec")).filter((f) => /\.(md|yaml)$/.test(f))) put(root, `spec/${f}`, get(root, `spec/${f}`).replace(/<[^<>\n]+>/g, "a real answer<br>"));
    assert.match(cli("check", root).out, /AGENTS\.md has 1 left, the first is <What this project is/); put(root, "AGENTS.md", "# Ours\n");
    assert.equal(spawnSync(process.execPath, [`${HOME}/studio/build.mjs`, "."], { cwd: root }).status, 0);
    const before = snapshot(root); r = cli("check", root); assert.equal(r.code, 0, r.all); assert.deepEqual(snapshot(root), before, "check wrote something");
    put(root, `${HOME}/studio/spec.js`, "broken"); rmSync(join(root, `.claude/skills/${TOOL.prefix}-oracle/SKILL.md`));
    r = cli("check", root); assert.equal(r.code, 1); assert.match(r.err, /SKILL\.md {2}· is missing[^]*spec\.js {2}· was changed/);
    assert.equal(cli("check", fresh()).code, 2);
  },

  "check keeps checks that did not run apart from open points, and checks links without packages"() {
    const root = ready(), table = "# Traceability\n\n| Requirement | Business rule | Screen | Operation | Test |\n|---|---|---|---|---|\n| REQ-01 | BR-01 | SCR-01 | listItems, takeItem | TC-01, TC-02 |\n";
    put(root, "spec/TRACEABILITY.md", table);
    for (const f of readdirSync(join(root, "spec")).filter((f) => /\.(md|yaml)$/.test(f))) put(root, `spec/${f}`, get(root, `spec/${f}`).replace(/<[^<>\n]+>/g, "a real answer<br>"));
    put(root, "AGENTS.md", "# Ours\n");
    const says = (code, ...lines) => { assert.equal(spawnSync(process.execPath, [`${HOME}/studio/build.mjs`, "."], { cwd: root }).status, 0); const r = cli("check", root); assert.equal(r.code, code, r.all); for (const line of lines) assert.ok(r.out.includes(line), `${line}\n${r.out}`); return r.out; };
    // Without the packages nothing is open, but the contract check did not run. The command to install it is named once.
    // The links are checked all the same, because the copy reads openapi.yaml with its own YAML reader.
    const out = says(4, "Links between IDs: in order\n", "API contract: not run, install the packages first (below)\n", `Install the packages once, then run check again:\n  npm ci --prefix ${HOME}/tools/contract`, "the checks that ran found nothing open. API contract did not run, so nothing is known about it yet");
    assert.equal(out.split("npm ci").length, 2, out); assert.doesNotMatch(out, /starter prompts are left/);
    // The stored YAML reader reaches the project unchanged, since no path in it is adapted.
    for (const file of walk(join(ROOT, "tools/contract/vendor")).filter((f) => !f.endsWith("/"))) assert.ok(readFileSync(join(root, HOME, "tools/contract/vendor", file)).equals(readFileSync(join(ROOT, "tools/contract/vendor", file))), file);
    // YAML that no reader accepts, such as a method given twice, is found offline.
    const contract = get(root, "spec/openapi.yaml"), twice = contract.replace(/^( {4})(get|post):/m, "$1$2: {}\n$1$2:");
    assert.notEqual(twice, contract);
    put(root, "spec/openapi.yaml", twice);
    says(3, "Links between IDs: open points\n", "Map keys must be unique", "API contract: not run");
    put(root, "spec/openapi.yaml", contract);
    // Operations that are no HTTP calls are listed in OPERATIONS.md. The links are then checked without any package.
    for (const f of ["openapi.yaml", "contract-cases.json", "fixtures.json"]) rmSync(join(root, "spec", f));
    put(root, "spec/OPERATIONS.md", get(root, `${HOME}/templates/OPERATIONS.md`).replace(/^\| <operationName>.*$/m, "| listItems | Lists | – | items | – | BR-01 |\n| takeItem | Takes one | id | the item | TAKEN | BR-01 |"));
    assert.doesNotMatch(get(root, "spec/OPERATIONS.md"), /\]\(\.\.\//, "a link of the starter breaks once it is copied into spec/");
    says(0, "Links between IDs: in order\n", "API contract: no HTTP API. The operations in spec/OPERATIONS.md are checked with the links\n", "these checks found nothing open");
    put(root, "spec/OPERATIONS.md", get(root, "spec/OPERATIONS.md").replace("| takeItem |", "| grabItem |"));
    says(3, "missing · takeItem · is not defined in OPERATIONS.md. Was it renamed to grabItem?");
  },

  "a small setup delivers fewer starter files, stays small and passes once they are filled in"() {
    const root = fresh(), init = run(ROOT, "init", root, "--small");
    assert.equal(init.code, 0, init.all); assert.match(init.out, /Small setup: spec\/ gets PRD\.md, DESIGN\.md/); assert.match(init.out, /check \. after each change in spec\//);
    assert.deepEqual(readdirSync(join(root, "spec")).sort(), ["DESIGN.md", "HANDOFF.md", "PRD.md", "TESTS.md", "TRACEABILITY.md"]);
    assert.ok(!existsSync(join(root, "blueprint")) && existsSync(join(root, HOME, "templates/DOMAIN.md")) && existsSync(join(root, HOME, "templates/OPERATIONS.md")));
    assert.equal(JSON.parse(get(root, MANIFEST)).profile, "small");
    // A later run keeps it small and adds nothing.
    const before = snapshot(root), again = cli("init", root); assert.equal(again.code, 0, again.all); assert.deepEqual(snapshot(root), before);
    assert.equal(cli("check", root).code, 3);
    put(root, "spec/TRACEABILITY.md", "# Traceability\n\n| Requirement | Business rule | Screen | Test |\n|---|---|---|---|\n| REQ-01 | BR-01 | SCR-01 | TC-01, TC-02 |\n");
    for (const f of readdirSync(join(root, "spec"))) put(root, `spec/${f}`, get(root, `spec/${f}`).replace(/<[^<>\n]+>/g, "a real answer<br>"));
    put(root, "AGENTS.md", "# Ours\n");
    const r = cli("check", root); assert.equal(r.code, 0, r.all); assert.match(r.out, /Canvas: not part of this project\nLinks between IDs: in order\nAPI contract: not part of this project/);
    assert.equal(cli("check", root, "--small").code, 2);
  },

  "a full setup that turns out small is made small, and its unused canvas and starter lanes are not reported"() {
    const root = ready(), spec = (f) => existsSync(join(root, "spec", f));
    // A project as in the re-trial: a few files edited, the screens in mockup.html, the canvas and the other starters as delivered.
    for (const f of ["PRD.md", "DESIGN.md", "ARCHITECTURE.md"]) put(root, `spec/${f}`, `${get(root, `spec/${f}`)}\nOurs.\n`);
    put(root, "mockup.html", "<!doctype html><title>Mockup</title>\n");
    const checked = cli("check", root);
    assert.match(checked.out, /Canvas: not used\. The project shows its screens in mockup\.html/, checked.all);
    assert.doesNotMatch(checked.out, /listItems is not linked|data\.js is out of date/);
    assert.match(checked.out, /work packages: none of the project's own yet\. Frontend, Backend, QA are the starter's examples/);
    // A dry run only tells.
    const before = snapshot(root), dry = cli("init", root, "--small", "--dry-run");
    assert.equal(dry.code, 0, dry.all); assert.deepEqual(snapshot(root), before);
    assert.match(dry.out, /delete +spec\/openapi\.yaml +· is not part of a small setup and was still as delivered/);
    assert.match(dry.out, /keep +spec\/ARCHITECTURE\.md +· is not part of a small setup, but it was changed, so it stays/);
    assert.match(dry.out, /would be deleted, because nobody had changed them/);
    // The changed design and architecture still link to these starters, so they stay.
    assert.match(dry.out, /keep +spec\/tokens\.json +· is not part of a small setup, but a file that stays links to it, so it stays/);
    assert.match(dry.out, /keep +spec\/DOMAIN\.md +· is not part of a small setup, but a file that stays links to it/);
    const small = cli("init", root, "--small");
    assert.equal(small.code, 0, small.all);
    assert.deepEqual(readdirSync(join(root, "spec")).sort(), ["ARCHITECTURE.md", "DESIGN.md", "DOMAIN.md", "HANDOFF.md", "PRD.md", "TESTS.md", "TRACEABILITY.md", "tokens.json"]);
    assert.deepEqual(broken(root), []);
    assert.ok(!existsSync(join(root, "blueprint")) && !spec("openapi.yaml") && existsSync(join(root, "mockup.html")));
    const manifest = JSON.parse(get(root, MANIFEST));
    assert.equal(manifest.profile, "small"); assert.ok(manifest.files["spec/ARCHITECTURE.md"] && !manifest.files["spec/openapi.yaml"] && !manifest.files["blueprint/index.html"]);
    assert.match(cli("check", root).out, /Canvas: not part of this project\n/);
    const after = snapshot(root), again = cli("init", root); assert.equal(again.code, 0, again.all); assert.deepEqual(snapshot(root), after); assert.doesNotMatch(again.out, /marked keep/);
    assert.ok(JSON.parse(get(root, MANIFEST)).files["spec/ARCHITECTURE.md"], "a later run forgot a kept starter");
    // Starters that nobody changed take the small version, whose links lead to the toolkit, so the starters they named can go.
    const plain = ready();
    put(plain, "mockup.html", "<!doctype html><title>Mockup</title>\n");
    assert.equal(cli("init", plain, "--small").code, 0);
    assert.deepEqual(readdirSync(join(plain, "spec")).sort(), ["DESIGN.md", "HANDOFF.md", "PRD.md", "TESTS.md", "TRACEABILITY.md"]);
    assert.deepEqual(broken(plain), []); assert.match(get(plain, "spec/DESIGN.md"), new RegExp(`\\]\\(\\.\\./${HOME}/templates/tokens\\.json\\)`));
    const smallNew = fresh(); assert.equal(run(ROOT, "init", smallNew, "--small").code, 0);
    assert.equal(get(plain, "spec/DESIGN.md"), get(smallNew, "spec/DESIGN.md"), "an untouched starter differs from the one of a new small setup");
    // A canvas that somebody drew on stays whole, with the data built from the specification.
    const drawn = ready();
    put(drawn, "blueprint/views.js", `${get(drawn, "blueprint/views.js")}\n// ours\n`);
    put(drawn, "mockup.html", "<!doctype html><title>Mockup</title>\n");
    assert.doesNotMatch(cli("check", drawn).out, /Canvas: not used/);
    const kept = cli("init", drawn, "--small");
    assert.equal(kept.code, 0, kept.all); assert.match(kept.out, /keep +blueprint\/data\.js/);
    assert.deepEqual(readdirSync(join(drawn, "blueprint")).sort(), ["data.js", "index.html", "mock.js", "product.css", "views.js"]);
  },

  "the copy inside a project makes that project small as a checkout would, and refuses while its toolkit is damaged"() {
    // Two projects as in the third trial: the screens in mockup.html, a few starters edited, the rest as delivered.
    const [mine, theirs] = [ready(), ready()], own = (...args) => { const r = spawnSync(process.execPath, [`${HOME}/cli/main.mjs`, ...args], { cwd: mine, encoding: "utf8" }); return { code: r.status, out: r.stdout, err: r.stderr, all: r.stdout + r.stderr }; };
    for (const root of [mine, theirs]) { for (const f of ["PRD.md", "DESIGN.md"]) put(root, `spec/${f}`, `${get(root, `spec/${f}`)}\nOurs.\n`); put(root, "mockup.html", "<!doctype html><title>Mockup</title>\n"); }
    assert.match(own("check", ".").out, new RegExp(`Run node ${HOME}/cli/main\\.mjs init \\. --small --dry-run from the project folder`));
    // A damaged toolkit stops it before anything is planned.
    const tool = `${HOME}/cli/text.mjs`, good = get(mine, tool);
    put(mine, tool, `${good}// edited\n`);
    let before = snapshot(mine), r = own("init", ".", "--small");
    assert.equal(r.code, 1, r.all); assert.match(r.err, /problem +karsa\/cli\/text\.mjs/); assert.match(r.err, /Run init from a checkout/); assert.deepEqual(snapshot(mine), before);
    put(mine, tool, good);
    // A dry run only tells, and names no upstream step.
    before = snapshot(mine); r = own("init", ".", "--small", "--dry-run");
    assert.equal(r.code, 0, r.all); assert.deepEqual(snapshot(mine), before);
    assert.match(r.out, /delete +spec\/openapi\.yaml +· is not part of a small setup and was still as delivered/); assert.doesNotMatch(r.out, /Upstream|no Git history/);
    r = own("init", ".", "--small"); assert.equal(r.code, 0, r.all);
    assert.equal(cli("init", theirs, "--small").code, 0);
    // The same files with the same bytes, and the same manifest, as when the checkout makes the other project small.
    const content = (root) => Object.fromEntries(walk(root).filter((p) => !p.endsWith("/")).map((p) => [p, readFileSync(join(root, p), "base64")]));
    assert.deepEqual(content(mine), content(theirs));
    assert.equal(JSON.parse(get(mine, MANIFEST)).profile, "small"); assert.deepEqual(broken(mine), []);
    assert.ok(!existsSync(join(mine, "blueprint")) && !existsSync(join(mine, "spec/openapi.yaml")));
    // It stays small, and a later run of the copy changes nothing.
    before = snapshot(mine); r = own("init", ".", "--small"); assert.equal(r.code, 0, r.all); assert.deepEqual(snapshot(mine), before);
  },

  "check names a weak handoff, fixtures that nothing compares and what it did not run"() {
    const root = ready(), handoff = "spec/HANDOFF.md", cases = JSON.parse(get(root, "spec/contract-cases.json")), own = (...args) => { const r = spawnSync(process.execPath, [`${HOME}/cli/main.mjs`, ...args], { cwd: root, encoding: "utf8" }); return { code: r.status, out: r.stdout, err: r.stderr }; };
    symlinkSync(join(ROOT, "tools/contract/node_modules"), join(root, HOME, "tools/contract/node_modules"));
    assert.match(cli("check", root).out, /Handoff: not filled in yet/);
    put(root, "spec/TRACEABILITY.md", "# Traceability\n\n| Requirement | Business rule | Screen | Operation | Test |\n|---|---|---|---|---|\n| REQ-01 | BR-01 | SCR-01 | listItems, takeItem | TC-01, TC-02 |\n");
    for (const f of readdirSync(join(root, "spec")).filter((f) => /\.(md|yaml)$/.test(f))) put(root, `spec/${f}`, get(root, `spec/${f}`).replace(/<[^<>\n]+>/g, "a real answer<br>"));
    put(root, "AGENTS.md", "# Ours\n");
    const build = () => assert.equal(spawnSync(process.execPath, [`${HOME}/studio/build.mjs`, "."], { cwd: root }).status, 0), good = get(root, handoff);
    const says = (code, ...lines) => { build(); const r = cli("check", root); assert.equal(r.code, code, r.all); for (const line of lines) assert.ok(r.out.includes(line), `${line}\n${r.out}`); return r.out; };
    assert.doesNotMatch(says(0, "Fixtures: 1 entry named for the contract check\n  not compared: /start/people, /start/items/1\n", "Handoff: in order\n  work packages: Frontend, Backend, QA\n", "Not run or not looked at:\n  - the canvas in a browser"), /provider-cases|journeys/);

    // The copy inside the project checks the same and cannot write.
    assert.deepEqual([own("check", ".").code, own("check", ".").out], [0, cli("check", root).out]);
    for (const args of [["init", "."], ["init", fresh()], ["init", fresh(), "--small"], ["init", "..", "--small"], ["remove", "."], ["remove", fresh()]]) { const before = snapshot(root), r = own(...args); assert.equal(r.code, 2, args.join(" ")); assert.match(r.err, /can check, and it can make its own project small/); assert.deepEqual(snapshot(root), before); }

    for (const [text, ...lines] of [
      ["# Handoff\n", 'has no "Next action:" with an answer', 'has no "Not checked:" with an answer'],
      [good.replace(/^- Next action:.*$/m, "- Next action:"), 'has no "Next action:"'],
      [good.replace(/^(\| Backend \|[^|]*\|)[^|]*\|/m, "$1 |"), 'has no "Owned files" for Backend'],
      [good.replace(/^### QA$/m, "### Somebody else"), "has no heading with a list of tasks for QA"],
      [good.replace(/^\| Frontend \|/m, "| – |"), 'has a lane without a name (–). No lanes? Delete the Lanes section, the lane sections and Integration, and record them under "Omitted sections" in spec/PRD.md'],
    ]) { put(root, handoff, text); says(3, "Handoff: open points", ...lines.map((line) => `  - ${handoff} ${line}`)); }
    rmSync(join(root, handoff)); says(3, "Handoff: open points");
    put(root, handoff, good.replace(/^\| Frontend \|/m, "| **Frontend** |").replace(/^\| Backend \|/m, "| [Backend](#backend) |").replace(/^### QA$/m, "### `QA`\n\n#### Tasks\n")); says(0, "Handoff: in order");
    put(root, handoff, good.replace(/^(- Next action:).*$/m, "$1\n  - build the first screen").replace(/^- Checks:.*$/m, "- **Checks:** `npm test`").replace(/\n## Lanes[^]*?(?=\n## Waiting)/, "").replace(/\n## Integration[^]*$/, "\n")); says(0, "no work packages");
    put(root, handoff, good);

    const record = { code: "TAKEN" }, valid = (...at) => put(root, "spec/contract-cases.json", JSON.stringify({ ...cases, valid: at.map((a) => ({ name: a, schema: "Error", file: "fixtures.json", at: a })) }));
    put(root, "spec/fixtures.json", JSON.stringify({ people: ["Ana"], states: { up: record, "a/b": record } }));
    valid(); says(3, "Fixtures: open points\n  - nothing compares spec/fixtures.json");
    put(root, "spec/provider-cases.json", '{"seeds": {"a": {"$from": "fixtures.json#/states"}}}'); assert.doesNotMatch(says(0, "Fixtures: spec/provider-cases.json compares what the mock answers from them\n", "provider.mjs spec --url"), /not compared/); rmSync(join(root, "spec/provider-cases.json"));
    valid("/states/up"); says(0, "Fixtures: 1 entry named for the contract check\n  not compared: /people, /states/a~1b\n");
    valid("/states/up", "/states/a~1b"); put(root, "spec/provider-cases.json", "{}"); put(root, "spec/journeys.json", "{}"); says(0, "not compared: /people\n", "provider.mjs spec --url", "journey.mjs spec");
    put(root, "spec/fixtures.json", JSON.stringify({ states: { up: { state: "ok" }, "a/b": record } })); says(3, "API contract: open points", "/states/up: fails /code required");
    put(root, "spec/fixtures.json", "{"); const broken = cli("check", root); assert.equal(broken.code, 3, broken.all); assert.match(broken.out, /spec\/fixtures\.json is not valid JSON/);
  },

  "check asks for the approved mockup once the project has code of its own"() {
    const root = ready(), design = "spec/DESIGN.md";
    symlinkSync(join(ROOT, "tools/contract/node_modules"), join(root, HOME, "tools/contract/node_modules"));
    put(root, "spec/TRACEABILITY.md", "# Traceability\n\n| Requirement | Business rule | Screen | Operation | Test |\n|---|---|---|---|---|\n| REQ-01 | BR-01 | SCR-01 | listItems, takeItem | TC-01, TC-02 |\n");
    for (const f of readdirSync(join(root, "spec")).filter((f) => /\.(md|yaml)$/.test(f))) put(root, `spec/${f}`, get(root, `spec/${f}`).replace(/<[^<>\n]+>/g, "a real answer<br>"));
    put(root, "AGENTS.md", "# Ours\n");
    const says = (code, line) => { assert.equal(spawnSync(process.execPath, [`${HOME}/studio/build.mjs`, "."], { cwd: root }).status, 0); const r = cli("check", root); assert.equal(r.code, code, r.all); if (line) assert.ok(r.out.includes(line), `${line}\n${r.out}`); else assert.doesNotMatch(r.out, /Mockup approval/); };
    put(root, "mockup.html", "<p>All screens</p>\n"); put(root, "notes/plan.txt", "later\n"); put(root, "node_modules/x/index.js", "\n"); says(0);
    put(root, "app/src/main.js", "export {};\n"); says(3, 'Mockup approval: open points\n  - the project has code (app/src/main.js), and spec/DESIGN.md has no "Mockup approved:" line');
    put(root, design, get(root, design).replace(/^- Mockup approved:.*$/m, "- **Mockup approved:** 2026-12-31, Ana, mockup.html r2")); says(0, "Mockup approval: recorded in spec/DESIGN.md");
  },

  "check calls a starter API contract a gap once the architecture is decided"() {
    const root = ready(), arch = "spec/ARCHITECTURE.md", starter = get(root, arch);
    const gap = "API contract: open points\n  - spec/openapi.yaml still holds starter prompts, while spec/ARCHITECTURE.md has ADR-01.";
    // A fresh project: starter prompts everywhere are an early stage.
    let r = cli("check", root); assert.equal(r.code, 3, r.all); assert.match(r.out, /That is normal as long as starter prompts are left/); assert.ok(!r.out.includes(gap), r.out);
    // A proposed decision of its own, code or not: the starter contract is now a gap, and nothing calls it normal.
    put(root, arch, starter.replace("## ADR-01 · <Decision>", "## ADR-01 · One Node server with SQLite").replace("- **Status:** <proposed, accepted by whom and when, or replaced by ADR-nn>", "- **Status:** proposed"));
    r = cli("check", root); assert.equal(r.code, 3, r.all); assert.ok(r.out.includes(gap), r.out);
    // No code yet: nothing is called built, and a project without HTTP is sent to OPERATIONS.md.
    assert.match(r.out, /Write the operations that the code is to serve/); assert.match(r.out, /nothing is built yet, so the API contract comes next/); assert.doesNotMatch(r.out, /built project|That is normal/);
    assert.match(r.out, new RegExp(`following karsa-contract\\. Without an HTTP API, copy ${HOME}/templates/OPERATIONS\\.md to spec/OPERATIONS\\.md and list the operations there, then delete spec/openapi\\.yaml`));
    // Code of the project's own, with or without spec/DESIGN.md: now it is a gap of the built project.
    put(root, "src/server.js", "export {};\n"); r = cli("check", root); assert.equal(r.code, 3, r.all);
    assert.match(r.out, /Write the operations that the code serves/); assert.match(r.out, /has code, so the starter API contract is a gap of the built project/); assert.doesNotMatch(r.out, /That is normal|nothing is built yet/);
    rmSync(join(root, "spec/DESIGN.md")); assert.match(cli("check", root).out, /gap of the built project/);
    rmSync(join(root, "src"), { recursive: true });
    // A decision inside code is no decision, and a written contract closes the gap.
    put(root, arch, `${starter}\n\`\`\`\n## ADR-02 · Shown as an example\n\`\`\`\n`); assert.ok(!cli("check", root).out.includes("ARCHITECTURE.md has ADR"));
    put(root, arch, starter.replace("## ADR-01 · <Decision>", "## ADR-01 · One Node server with SQLite"));
    put(root, "spec/openapi.yaml", get(root, "spec/openapi.yaml").replace(/<[^<>\n]+>/g, "Shop"));
    r = cli("check", root); assert.ok(!r.out.includes("still holds starter prompts"), r.out); assert.match(r.out, /API contract: not run/);
  },

  "remove takes the setup away and nothing else"() {
    const root = fresh(), own = { "AGENTS.md": "# Ours\nRead karsa/README.md first.\n", "src/app.js": "x\n", ".claude/settings.json": "{}\n", [`.claude/skills/${TOOL.prefix}-rooms/SKILL.md`]: "our own skill\n", ".agents/skills/deploy/SKILL.md": "ours\n" };
    for (const [path, text] of Object.entries(own)) put(root, path, text);
    const before = snapshot(root); assert.equal(cli("init", root).code, 0);
    put(root, "spec/PRD.md", "# Edited\n"); const during = snapshot(root), dry = cli("remove", root, "--dry-run");
    assert.equal(dry.code, 0); assert.deepEqual(snapshot(root), during, "a dry run changed something");
    const planned = [...dry.out.matchAll(/^ {2}delete {4}(.+)$/gm)].map((m) => m[1]), done = cli("remove", root), after = snapshot(root);
    assert.equal(done.code, 0, done.all); assert.deepEqual(planned.sort(), Object.keys(during).filter((p) => !p.endsWith("/") && !(p in after)).sort());
    for (const [path, state] of Object.entries(before)) assert.equal(after[path], state, `${path} was touched`);
    for (const path of Object.keys(during).filter((p) => /^(spec|blueprint)\/|^CLAUDE\.md$/.test(p))) assert.equal(after[path], during[path], `${path} was touched`);
    assert.deepEqual(Object.keys(after).filter((p) => !(p in before) && !/^(spec|blueprint)\/|^CLAUDE\.md$/.test(p)), [], "something of the setup is left");
    assert.match(done.out, /canvas in blueprint\/index\.html no longer opens/); assert.match(done.out, /AGENTS\.md: line 2\n/);
    // Again, and back.
    refuses(root, 2, /has no karsa\/manifest\.json[^]*Nothing was deleted/, [], "remove");
    assert.equal(cli("init", root).code, 0); assert.equal(get(root, "spec/PRD.md"), "# Edited\n"); assert.match(cli("check", root).out, /Setup: version/);
    const bare = ready(); assert.equal(cli("remove", bare).code, 0); assert.deepEqual(readdirSync(bare).sort(), ["AGENTS.md", "CLAUDE.md", "blueprint", "spec"]);
  },

  "remove keeps and names what was changed or added"() {
    const root = ready(), kept = { [`${HOME}/rules/README.md`]: "our rule\n", [`.claude/skills/${TOOL.prefix}-oracle/SKILL.md`]: "ours now\n", [`.agents/skills/${TOOL.prefix}-mock/notes.txt`]: "note\n", [`${HOME}/studio/extra.js`]: "x\n", [`${HOME}/tools/contract/node_modules/yaml/index.js`]: "x\n" };
    for (const [path, text] of Object.entries(kept)) put(root, path, text);
    const ignore = get(root, `${HOME}/.gitignore`), dry = cli("remove", root, "--dry-run"), r = cli("remove", root); assert.equal(r.code, 0, r.all);
    assert.deepEqual(walk(root).filter((p) => !p.endsWith("/") && /^karsa\/|^\./.test(p)).sort(), [...Object.keys(kept), `${HOME}/.gitignore`].sort());
    for (const [path, text] of Object.entries(kept)) assert.equal(get(root, path), text); assert.equal(get(root, `${HOME}/.gitignore`), ignore);
    for (const out of [dry.out, r.out]) for (const name of ["rules/README.md  · was changed", "karsa-oracle/SKILL.md  · was changed", "karsa-mock/notes.txt  · did not come", "studio/extra.js  · did not come", "contract/node_modules/  · did not come"]) assert.ok(out.includes(name), name);
  },

  "remove needs a valid manifest and follows it only to places of the setup"() {
    const above = fresh(); mkdirSync(above); renameSync(ready(), join(above, "shop")); refuses(above, 2, /Nothing was deleted/, [], "remove");
    const like = fresh(); cpSync(join(ROOT, "skills"), join(like, HOME, "skills"), { recursive: true }); put(like, `${HOME}/AGENTS.md`, "a checkout"); refuses(like, 2, /A checkout of Karsa has no such file/, [], "remove");
    assert.equal(cli("remove", ROOT).code, 2); assert.equal(cli("remove", fresh()).code, 2);
    const good = JSON.parse(get(ready(), MANIFEST));
    for (const text of ["{", "[]", JSON.stringify({ ...good, format: 2 }), JSON.stringify({ ...good, files: { "../x": { kind: "toolkit", sha256: "0".repeat(64) } } })]) { const root = ready(); put(root, MANIFEST, text); refuses(root, 2, /cannot be read|newer version/, [], "remove"); }
    // Edited by hand: true hashes of files that are not from the setup.
    const root = ready(), hash = (path) => createHash("sha256").update(readFileSync(join(root, path))).digest("hex"), strangers = ["src/app.js", ".claude/skills/deploy/SKILL.md", "AGENTS.md", "spec/PRD.md"];
    put(root, "src/app.js", "x"); put(root, ".claude/skills/deploy/SKILL.md", "ours");
    put(root, MANIFEST, JSON.stringify({ ...good, files: { ...good.files, ...Object.fromEntries(strangers.map((p) => [p, { kind: "toolkit", sha256: hash(p) }])) } }));
    const r = cli("remove", root); assert.equal(r.code, 0); for (const p of strangers) { assert.ok(existsSync(join(root, p)), p); assert.ok(r.out.includes(`keep      ${p}`)); } assert.equal(existsSync(join(root, HOME)), false);
  },

  "remove follows no link out of the project and leaves links alone"() {
    for (const folder of [".claude", ".agents/skills", `${HOME}/studio`]) {
      const root = ready(), outside = fresh(); renameSync(join(root, folder), outside); symlinkSync(outside, join(root, folder)); const before = snapshot(outside), r = cli("remove", root);
      assert.equal(r.code, 0, r.all); assert.match(r.out, /leads outside the project/); assert.deepEqual(snapshot(outside), before); assert.ok(lstatSync(join(root, folder)).isSymbolicLink());
    }
    const moved = ready(), outside = fresh(); renameSync(join(moved, HOME), outside); symlinkSync(outside, join(moved, HOME)); refuses(moved, 2, /Nothing was deleted/, [outside], "remove");
    const file = ready(), text = join(base, "same text"); renameSync(join(file, HOME, "LICENSE"), text); symlinkSync(text, join(file, HOME, "LICENSE")); assert.match(cli("remove", file).out, /LICENSE {2}· is not a regular file/); assert.ok(existsSync(text));
    const root = fresh(); mkdirSync(join(root, ".agents/skills"), { recursive: true }); mkdirSync(join(root, ".claude")); symlinkSync("../.agents/skills", join(root, ".claude/skills")); assert.equal(cli("init", root).code, 0);
    assert.equal(cli("remove", root).code, 0); assert.deepEqual(readdirSync(join(root, ".claude/skills")), []); assert.equal(cli("init", root).code, 0, "the link still works");
  },

  "a removal that is cut off can be repeated, and a late change is kept"() {
    const root = ready(), steps = planRemoval(root), late = `${HOME}/studio/studio.js`; put(root, late, "changed after the plan");
    assert.throws(() => remove(root, steps), (e) => e.code === "changed" && e.deleted > 0); assert.equal(get(root, late), "changed after the plan"); assert.ok(existsSync(join(root, MANIFEST)));
    writeFileSync(join(root, HOME, `LICENSE.${HOME}-tmp`), "half"); // left by an init that was cut off
    const again = cli("remove", root); assert.equal(again.code, 0, again.all); assert.deepEqual(walk(root).filter((p) => p.startsWith(`${HOME}/`) && !p.endsWith("/")), [late]);
    const last = ready(); for (const p of walk(last).reverse()) if (/^karsa\/|^\./.test(p) && p !== MANIFEST && p !== `${HOME}/`) rmSync(join(last, p), { recursive: true });
    assert.equal(cli("remove", last).code, 0); assert.equal(existsSync(join(last, HOME)), false);
  },

  "wrong arguments and places are refused"() {
    const file = fresh(); writeFileSync(file, "x");
    for (const args of [[], ["init"], ["init", "a", "b"], ["check", "a", "--dry-run"], ["remove"], ["remove", "a", "b"], ["delete", "a"], ["init", "a", "--force"], ["init", file], ["init", join(file, "below")], ["init", ROOT], ["init", join(ROOT, "examples/new")]]) assert.equal(cli(...args).code, 2, args.join(" "));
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

// Every group has its own folders, so three processes share the work. `node cli/test.mjs <word>` runs only the groups with that word in their name.
const PARTS = 3, [, , wanted, part] = process.argv;
let failed = 0;
if (!wanted) {
  rmSync(base, { recursive: true });
  const codes = await Promise.all(Array.from({ length: PARTS }, (_, i) => new Promise((done) => { spawn(process.execPath, [process.argv[1], "all", String(i)], { stdio: "inherit" }).on("exit", done); })));
  failed = codes.filter((code) => code !== 0).length;
} else try {
  for (const [name, test] of Object.entries(tests).filter(([name], i) => (part ? i % PARTS === Number(part) : name.includes(wanted)))) try { await test(); } catch (e) { failed++; console.error(`failed · ${name}\n${e.stack}`); }
} finally { rmSync(base, { recursive: true, force: true }); }
if (failed) process.exitCode = 1;
else if (!wanted) console.log(`Command line: ${Object.keys(tests).length} groups of cases passed`);
