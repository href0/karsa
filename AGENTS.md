# Working in Karsa

## Resume from the repository

Use one issue per session unless the user requests a different scope. A fresh Codex or Claude Code session must work from the repository and issue number alone. Read the [portable checkpoint](docs/HANDOFF.md#checkpoint-for-an-issue-or-pr) before resuming. Follow [karsa-handoff](skills/karsa-handoff/SKILL.md) directly if native discovery is unavailable. Never require a previous agent's transcript or session ID.

1. Identify the current branch, the latest main SHA and local changes. Preserve unrelated work. Read [HANDOFF](docs/HANDOFF.md) and the user's current instruction.
2. Open [the tracker](https://github.com/href0/karsa/issues/1), the relevant issue with its latest comments and [open PRs](https://github.com/href0/karsa/pulls). Follow the explicit task first. For a generic request to continue, resume the relevant unfinished work before starting another issue.
3. Check dependencies and evidence on the current revision. A closed issue marked duplicate or not planned does not prove delivery. Inspect the replacement or the decision. If live access is unavailable, say which revision is known and what is unverified. Never infer completion from chat history.
4. Select one actionable issue using [the delivery plan](docs/PLAN.md). State its number, intended result, affected files and verification. Read the matching skill and only the linked product, design and contract material. Avoid loading the full backlog.
5. Before editing, check overlapping changes and the current branch owner. Do not duplicate an active PR. If a contract changed upstream, compare the affected operations and tests before proceeding.

## Shared instructions, rules and skills

Read [the review rules](rules/README.md) before editing unless already loaded. Use the relevant [skill](skills/README.md) from the repository root. Resolve skill references from the canonical `skills/karsa-*/SKILL.md` location.

Edit only `AGENTS.md`, `rules/` and `skills/` for shared guidance. Keep `CLAUDE.md`, `.claude/rules`, `.claude/skills` and `.agents/skills` as relative symlinks. Never replace them with copies. See [agent setup](docs/AGENT_SETUP.md).

## Visual work

Read [the vision](docs/VISION.md) and run [karsa-upstream](skills/karsa-upstream/SKILL.md) once before design recommendations, component showcase, prototyping or UI audit work. Use the official npm release for Codex and Claude Code. Preserve approved decisions. Record source and freshness. Skip this step for unrelated work.

## Delivery rules

- Write repository guidance in English. Preserve the language of the target interface.
- Select one feature slice and read only its linked product, design and contract material. State unresolved assumptions where they affect behavior.
- Use rules/README.md to find the relevant review checklist. Keep templates generic and product details inside examples.
- For a behavior change, trace affected IDs through the contract, fixtures, mock, prototype and tests. Resolve conflicting definitions before relying on them.
- Work against a named revision. Do not silently widen permissions, change money units or break an accepted API.
- Run `python3 scripts/check.py` from the root. Record checks skipped and reasons. Never describe simulated actions as production safeguards.
- Record session progress using [the checkpoint format](docs/HANDOFF.md). Keep per-issue status in its issue or PR. Update the repository checkpoint when a merged change alters the next action, constraints or scope. Never store credentials or raw chat transcripts.
- Use scoped commits. Respect the user's instructions for publication, review and merge.


## Finish or pause

Report what actually changed, the branch or commit, checks run, remaining gaps and the next action. Distinguish local work from pushed changes and merged work. Link PRs to their issue. Close an implementation issue only when its acceptance criteria are evidenced on main. Respect the user's scope for GitHub writes. When working read-only, return the checkpoint in the response.
