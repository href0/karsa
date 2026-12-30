# Shared Codex and Claude Code setup

This page is about work on Karsa itself. For a project that uses Karsa see [agent support](AGENT_SUPPORT.md). Use a Git checkout with symbolic links enabled. Start either tool at the repository root. This configuration is scoped to Karsa and does not change personal settings.

## Edit once

| Edit this source | Codex entry | Claude Code entry |
|---|---|---|
| [AGENTS.md](../AGENTS.md) | AGENTS.md | CLAUDE.md → AGENTS.md |
| [skills/](../skills/) | .agents/skills → ../skills | .claude/skills → ../skills |
| [rules/](../rules/) | Read through AGENTS.md | .claude/rules → ../rules |

The four links use relative targets and Git mode 120000. Codex receives the review rules through the explicit reading instruction in AGENTS.md. The Markdown rules are project guidance, separate from shell execution policy. Only put shared review instructions under rules/.

Add a skill by creating one directory under skills/ with a SKILL.md whose name matches the directory. New skills are visible through both directory links. Edit the canonical files directly. Some editors replace a symlink when saving a file. Start a new session after changing guidance.

## Verify

```sh
python3 scripts/check_agent_links.py
git ls-files --stage -- CLAUDE.md .agents/skills .claude/skills .claude/rules
python3 scripts/check.py
```

All four index entries should begin with 120000. If Git materialized a link as one line of text, keep your changes safe and use a fresh checkout on a filesystem that supports symlinks. On Windows, enable Developer Mode or the appropriate privilege and clone with `git clone -c core.symlinks=true https://github.com/href0/karsa.git`. If symlinks are unavailable, ask the agent to read the three canonical paths directly.

## Design integration

[The adapter](UPSTREAM.md) adds one generated upstream skill alongside the tracked Karsa skills. Follow [karsa-upstream](../skills/karsa-upstream/SKILL.md) for task-scoped verification: verify local readiness and read/run or reuse task-specific evidence; default project init provisions the pin, standalone install needs authorization and sync requires intentional upgrade authorization. Remote freshness is separate. Both agents share the result. Edit integration behavior in scripts/uipro.py and skills/karsa-upstream/, never in generated assets.

## Try a skill

For product consultation from this checkout call `$karsa-assistant` in Codex or `/karsa-assistant` in Claude Code, or read [the assistant file](../skills/karsa-assistant/SKILL.md) explicitly. Its [role index](../skills/karsa-assistant/ROLES.md) is selectively readable through the same links. Direct Oracle, Invoker and functional entries are preserved. Do not initialize a project merely to consult. [Agent support](AGENT_SUPPORT.md#what-was-tested) lists what was tested with which version. For a browser-based session without a filesystem checkout, read the canonical files through GitHub. See [Project instructions](PROJECT_INSTRUCTIONS.md).

For separately authorized client/discovery verification, without a sign-in, `node scripts/try_agents.mjs claude=claude codex=codex` runs the installed clients on throwaway projects and on a clone of the last commit. An earlier check after a sync with 2.15.0 also listed UI UX Pro Max in both clients.

## Reuse in another project

Use [the command line](CLI.md). It keeps skills, rules and templates in their relative layout inside one folder, gives both tools a small file per skill and leaves existing instructions alone. Karsa's own AGENTS.md refers to its own tracker, so a project gets a different one. [Agent support](AGENT_SUPPORT.md) covers finding, calling and removing the skills there. The links in this repository stay. Removing a tracked link in Karsa itself fails the repository check.
