# Session handoff

Read [AGENTS.md](../AGENTS.md) first. This file records the last planning checkpoint. Verify live state before choosing work.

## Blueprint and specialist pilots · 2026-12-25

Karsa remains the working name. Branding exploration is paused and does not block delivery. See [role pilots](https://github.com/href0/karsa/issues/24) for the optional specialist work. Keep the direct functional skills available. The blueprint ends at a reviewed handoff for parallel client and service work.

## Target blueprint checkpoint · 2026-12-25

- **Done** — [Lereng](../examples/lereng/README.md) is stored as the approved target with its own specification and check. See ADR-007 and ADR-008 in the [decision log](DECISIONS.md).
- **Design source** — UI UX Pro Max 2.15.0 matched npm latest. The comparison is recorded in [the Lereng design notes](../examples/lereng/spec/DESIGN.md).
- **Still open** — Screen readers, real touch devices, Safari and Firefox. See [the plan](PLAN.md) for the two reusable studio follow-ups.
- **Next** — Continue the studio track with #2. For specialist work start with #26.

## Planning checkpoint · 2026-12-25

- **Implemented baseline** — [08fe659](https://github.com/href0/karsa/commit/08fe659bed47412d8336a91354dece1795523a11) introduced the 0.1 foundation, 13 skills, templates, three examples and the order lifecycle mock. The planning change adds the issue map and session workflow. It implements no 0.2 feature.
- **Observed evidence** — `python3 scripts/check.py` passed on the foundation. The suite checks local references, skill structure, JS syntax and five HTTP scenarios. Browser accessibility and the real provider remain unverified.
- **Next candidate** — [#2 · component inventory](https://github.com/href0/karsa/issues/2). At planning time no implementation PR was open. Check the issue, comments and PRs again before starting. If superseded, use [#1](https://github.com/href0/karsa/issues/1) and [the plan](PLAN.md).
- **First action** — Compare [Raka design](../examples/raka-pos/DESIGN.md) against the [studio](../examples/raka-pos/studio/index.html). Record observed states and keyboard behavior in a reusable matrix. Keep fixes separate.
- **Decisions** — English repository guidance, Indonesian POS copy, separate shipment and payment status, offline studio and isolated HTTP mock. Raka is the full reference. Booking and expenses are interaction studies.
- **Open decisions** — License selection requires the owner. Agent support and compatibility policy need evidence. The optional adapter must preserve offline use.

## Shared agent setup · partial progress on [#19](https://github.com/href0/karsa/issues/19)

Project-local links expose the same skills and rules in both CLIs. See [agent setup](AGENT_SETUP.md) for checks. This targeted change leaves #2 as the next general roadmap candidate. Distribution via the future CLI and a full discovery-to-handoff exercise remain open.

## Design source checkpoint

The [upstream adapter](UPSTREAM.md) and [decision log](DECISIONS.md) record the original UI UX Pro Max reference and the two-agent setup. The initial pin is 2.15.0. Verify the live registry before recommending changes. Fresh clones contain the adapter and lock. Use the setup instructions to generate the shared skill locally. Keep #2 as the next general candidate. The upstream MIT notice does not settle #22.

## Cold start

Use the GitHub connector to read main, the selected issue, its newest comments and linked PRs. With a local checkout and authenticated GitHub CLI, the equivalent checks include

```sh
git status --short --branch
git rev-parse HEAD
gh api repos/href0/karsa/commits/main --jq .sha
gh issue view 1 -R href0/karsa
gh pr list -R href0/karsa --state open
python3 scripts/next.py --live
```

Read the selected issue using `gh issue view NUMBER -R href0/karsa --comments` and inspect the PR diff before resuming. If a newer checkpoint conflicts with the current code, report the mismatch and follow the verified state.

## Checkpoint for an issue or PR

### Resume with only a repository and issue number

1. Start from current main guidance. Check the issue state, latest comments, linked PRs (including closed ones), reviews, head and base revisions. Inspect uncommitted work before switching branches. If the checkpoint is on a PR, leave a pointer on the issue when authorized.
2. Confirm the last pushed SHA is reachable on the named branch or merged on main. Compare the current diff and any upstream contract changes. If the branch advanced or was rewritten, explain what changed before continuing. A closed issue alone is not delivery evidence. A linked PR can contain several issues. Limit edits to the selected one.
3. Recover the decision, constraints, files, outstanding criteria and next check. Report any missing evidence. Never assume local-only files, installed tools, approvals or conversation state travel to the next environment. If work is missing, preserve the checkout and recover the branch or patch before overwriting anything.
4. Reproduce the smallest relevant check. State the issue, revision, verified outcome and next action. Continue the same work unless blocked by a dependency, conflicting review or the user's scope.

### Pause or finish

Use one short checkpoint per stopping point on the issue or linked PR, including before switching clients. Follow the user's publication scope. When read-only, return the same block inline and say it is unpublished. Keep secrets, personal paths and chat logs out. Record the prompt in plain language so the receiving tool needs no client-specific command.

```md
### Checkpoint · YYYY-MM-DD
- Repository / issue / PR / status / UTC date\n- Branch / base SHA / pushed head SHA / local-only changes and recovery location\n- Goal / scope limits / files to read first
- Done and evidence (paths, PR, test output)
- Still open (unchecked criteria, blockers, owners)
- Decisions and changed assumptions
- Client and version if known / prerequisites / commands with working directory / results / skipped checks and reasons
- Next action and expected result / blocker if any\n- Resume prompt in plain language (repository + issue number)
```

For multiple contributors, each lane records progress on its own issue. The integrator reconciles this snapshot when the recommended next step changes. Avoid concurrent edits to a shared progress journal.
