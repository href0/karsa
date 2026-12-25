# Shared Codex and Claude Code setup

Use a Git checkout with symbolic links enabled. Start either tool at the repository root. This configuration is scoped to Karsa and does not change personal settings.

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

[The adapter](UPSTREAM.md) adds one generated upstream skill alongside the tracked Karsa skills. Run `python3 scripts/uipro.py sync` before using upstream recommendations. Both agents share the result. Edit integration behavior in scripts/uipro.py and skills/karsa-upstream/, never in generated assets.

## Try a skill

| Tool | Local invocation | Linux discovery on 2026-12-25, without a sign-in or the upstream sync |
|---|---|---|
| Codex CLI | `$karsa-oracle` | 0.180.0 · 16 Karsa skills with both heroes via skills/list |
| Claude Code | `/karsa-oracle` | 2.1.358 · 16 Karsa skills with both heroes via initialization |

An earlier check after a sync with 2.15.0 also listed UI UX Pro Max in both clients. Try a short brief such as “Identify the booking conflict rules and open decisions for a two-room clinic.” Then run the corresponding karsa-handoff skill and verify the next action reflects the decisions. Discovery checks verify registration. They do not evaluate model output. For a browser-based session without a filesystem checkout, read the canonical files through GitHub. See [Project instructions](PROJECT_INSTRUCTIONS.md).

## Reuse in another project

Use [the command line](CLI.md). It keeps skills, rules and templates in their relative layout inside one folder, gives both tools a small file per skill and leaves existing instructions alone. Karsa's own AGENTS.md refers to its own tracker, so a project gets a different one. To remove the integration in a downstream checkout, unlink only the aliases you installed after verifying them with readlink. Keep the canonical files. Removing a tracked link in Karsa itself will fail the repository check.
