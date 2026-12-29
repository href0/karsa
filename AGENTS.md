# Working in Karsa

## Resume from the repository

1. Identify the current branch, the latest main SHA and local changes. Preserve unrelated work. Read [HANDOFF](docs/HANDOFF.md) and the user's current instruction.
2. Open [the tracker](https://github.com/href0/karsa/issues/1), the relevant issue with its latest comments and [open PRs](https://github.com/href0/karsa/pulls). Follow the explicit task first. For a generic request to continue, resume the relevant unfinished work before starting another issue.
3. Check dependencies and evidence on the current revision. A closed issue marked duplicate or not planned does not prove delivery. Inspect the replacement or the decision. If live access is unavailable, say which revision is known and what is unverified. Never infer completion from chat history. When sources disagree, follow [Resume](skills/karsa-handoff/SKILL.md#resume).
4. Select one actionable issue using [the delivery plan](docs/PLAN.md). State its number, intended result, affected files and verification. Read the matching skill and only the linked product, design and contract material. Avoid loading the full backlog.
5. Before editing, check overlapping changes and the current branch owner. Do not duplicate an active PR. If a contract changed upstream, compare the affected operations and tests before proceeding.

## Shared instructions, rules and skills

Read [the review rules](rules/README.md) before editing unless already loaded. For user-product consultation, start with [karsa-assistant](skills/karsa-assistant/SKILL.md) and its selective role index, before or after setup. Direct [Oracle](skills/karsa-oracle/SKILL.md), [Invoker](skills/karsa-invoker/SKILL.md) and [functional skill](skills/README.md) calls remain supported. For maintenance of Karsa itself, follow the resume protocol above and the relevant functional procedure; do not treat toolkit maintenance as consultation. Resolve skill references from the canonical `skills/karsa-*/SKILL.md` location.

Edit only `AGENTS.md`, `rules/` and `skills/` for shared guidance. Keep `CLAUDE.md`, `.claude/rules`, `.claude/skills` and `.agents/skills` as relative symlinks. Never replace them with copies. See [agent setup](docs/AGENT_SETUP.md).

## Visual work

Read [the vision](docs/VISION.md) and follow [karsa-upstream](skills/karsa-upstream/SKILL.md) before rendered design, a gallery, design system or upstream-dependent visual work. Require local readiness, canonical instructions and task-specific search evidence, or explicit owner authorization for independent fallback. Preserve approved decisions. Remote freshness is separate; skip registry work for unrelated tasks.

## Delivery rules

- Write repository guidance in English. Preserve the language of the target interface.
- Select one feature slice and read only its linked product, design and contract material. State unresolved assumptions where they affect behavior.
- Use rules/README.md to find the relevant review checklist. Keep templates generic and product details inside examples.
- For a behavior change, list the affected IDs with `node tools/trace/trace.mjs impact <ID> <spec directory>` and trace them through the contract, fixtures, mock, prototype and tests. See [the trace rules](docs/TRACEABILITY.md). Resolve conflicting definitions before relying on them.
- Work against a named revision. Do not silently widen permissions, change money units or break an accepted API.
- For read-only review reuse revision-matched evidence where it answers the question; run targeted deterministic checks only if relevant, authorized and available. For repository changes before a PR, run the required full `python3 scripts/check.py` from the root and follow [CONTRIBUTING.md](CONTRIBUTING.md). Baseline CI does not verify a new revision. It needs the pinned packages of [the contract check](docs/CONTRACTS.md#run-the-check) and TypeScript (`npm ci --prefix tools/typescript --ignore-scripts`), installed once per clone. Record checks skipped and reasons. Never describe simulated actions as production safeguards.
- Record session progress using [the checkpoint format](docs/HANDOFF.md). Keep per-issue status in its issue or PR. Update the repository checkpoint when a merged change alters the next action, constraints or scope. Never store credentials or raw chat transcripts.
- Use scoped commits. Respect the user's instructions for publication, review and merge.


## Finish or pause

Report what actually changed, the branch or commit, checks run, remaining gaps and the next action. Distinguish local work from pushed changes and merged work. Link PRs to their issue. Close an implementation issue only when its acceptance criteria are evidenced on main. Respect the user's scope for GitHub writes. When working read-only, return the checkpoint in the response.
