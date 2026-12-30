// Run the removal commands of docs/AGENT_SUPPORT.md exactly as they are written there, on throwaway projects.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = realpathSync(fileURLToPath(new URL("..", import.meta.url)));

/** The block of commands for a project without Node. */
export function removalCommands() {
  const block = readFileSync(join(ROOT, "docs/AGENT_SUPPORT.md"), "utf8").match(/^### Without Node or a checkout\n(?:(?!^##+ )[^])*?^```sh\n([^]*?)^```/m);
  assert.ok(block, 'docs/AGENT_SUPPORT.md has no commands under "Without Node or a checkout"');
  return block[1];
}

function test() {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "removal test ")));
  const put = (root, path, text) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); };
  const get = (root, path) => readFileSync(join(root, path), "utf8");
  /** Every file below a folder with its content. A link counts as a link. */
  const all = (root, path = "") => readdirSync(join(root, path), { withFileTypes: true }).flatMap((e) => {
    const at = `${path}${e.name}`;
    return e.isDirectory() ? all(root, `${at}/`) : [[at, lstatSync(join(root, at)).isSymbolicLink() ? `link ${readlinkSync(join(root, at))}` : readFileSync(join(root, at), "base64")]];
  });
  const files = (root) => Object.fromEntries(all(root));
  const init = (root) => { const r = spawnSync(process.execPath, [join(ROOT, "cli"), "init", root, "--no-upstream"], { encoding: "utf8" }); assert.equal(r.status, 0, r.stderr); };
  const remove = (cwd, shell = "sh") => spawnSync(shell, ["-c", removalCommands()], { cwd, encoding: "utf8" });
  const own = { "AGENTS.md": "# Ours\n\nBefore.\nRead karsa/README.md first.\nAfter.\n", "CLAUDE.md": "Our text\n@AGENTS.md\n", "notes karsa.txt": "x", ".claude/skills/karsa-rooms/SKILL.md": "ours\n", ".agents/skills/karsa-rooms/SKILL.md": "ours\n", ".claude/skills/deploy/SKILL.md": "ours\n" };
  try {
    for (const shell of ["sh", "bash", "dash", "zsh"].filter((s) => !spawnSync(s, ["-c", ":"]).error)) {
      const root = join(base, `project ${shell}`);
      for (const [path, text] of Object.entries(own)) put(root, path, text);
      init(root);
      // Generated upstream aliases are archived by exact target; an unrelated native skill stays.
      put(root, "karsa/skills/ui-ux-pro-max/SKILL.md", "synthetic pin\n");
      for (const agent of ["agents", "claude"]) symlinkSync("../../karsa/skills/ui-ux-pro-max", join(root, "." + agent, "skills", "ui-ux-pro-max"));
      // Work of the person inside the files of Karsa: a changed skill, an added file and a changed step.
      put(root, ".claude/skills/karsa-oracle/SKILL.md", "my change\n"); put(root, ".agents/skills/karsa-oracle/notes.md", "my notes\n"); put(root, "karsa/skills/karsa-oracle/SKILL.md", "my step\n"); put(root, "spec/PRD.md", "# Rooms\n");
      const before = files(root), done = remove(root, shell), after = files(root);
      assert.equal(done.status, 0, `${shell}: ${done.stderr}`);
      const back = (path) => path.replace(/^karsa-removed\/(claude|agents)\//, ".$1/skills/").replace(/^karsa-removed\//, "");
      assert.deepEqual(Object.fromEntries(Object.entries(after).map(([path, text]) => [back(path), text]).sort()), Object.fromEntries(Object.entries(before).sort()), `${shell}: a file was lost or changed`);
      assert.deepEqual(Object.keys(after).filter((p) => /^(karsa\/|\.(claude|agents)\/skills\/(?:karsa-(?!rooms\/)|ui-ux-pro-max$))/.test(p)), [], `${shell}: something of Karsa is left`);
      for (const [path, text] of Object.entries(own)) assert.equal(get(root, path), text, `${shell}: ${path}`);
      assert.match(done.stdout, /AGENTS\.md:4:Read karsa\/README\.md/);

      const again = remove(root, shell);
      assert.equal(again.status, 1); assert.match(again.stdout, /Nothing was moved/); assert.deepEqual(files(root), after);
      init(root); const second = files(root);
      assert.notEqual(remove(root, shell).status, 0, `${shell}: an earlier karsa-removed is not touched`); assert.deepEqual(files(root), second);
    }

    // One folder too high, next to a checkout of Karsa with unsaved work.
    const parent = join(base, "parent"); put(parent, "karsa/skills/karsa-oracle/SKILL.md", "checkout\n"); put(parent, "karsa/unsaved.txt", "work\n"); put(parent, ".claude/skills/karsa-oracle/SKILL.md", "other\n");
    const before = files(parent), high = remove(parent);
    assert.equal(high.status, 1); assert.deepEqual(files(parent), before);

    // Both agents share one skill folder through a link.
    const linked = join(base, "linked"); mkdirSync(join(linked, ".agents/skills"), { recursive: true }); mkdirSync(join(linked, ".claude")); symlinkSync("../.agents/skills", join(linked, ".claude/skills")); init(linked);
    assert.equal(remove(linked).status, 0); assert.deepEqual(readdirSync(join(linked, ".agents/skills")), []); assert.ok(lstatSync(join(linked, ".claude/skills")).isSymbolicLink() && !existsSync(join(linked, "karsa")));
    console.log("The documented removal without Node keeps the project's own skills, text and changes");
  } finally { rmSync(base, { recursive: true, force: true }); }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) test();
