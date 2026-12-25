# Session handoff

Read [AGENTS.md](../AGENTS.md) first. This file records the last planning checkpoint. Verify live state before choosing work.

## Brand discussion · paused

For naming or rebranding requests, start with [the brand exploration](BRANDING.md). The last open question compares the primordial mind as the origin of one idea with Zet as the guardian of alignment. Karsa remains the working name. No rename is authorized. The engineering queue is unchanged.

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

Use at a meaningful stopping point, including before changing sessions. Keep it short and update the same work item.

```md
### Checkpoint · YYYY-MM-DD
- Issue / branch / base SHA / last pushed SHA or local-only
- Done and evidence (paths, PR, test output)
- Still open (unchecked criteria, blockers, owners)
- Decisions and changed assumptions
- Checks run, failures and checks skipped
- Next action (one file, operation or command)
```

For multiple contributors, each lane records progress on its own issue. The integrator reconciles this snapshot when the recommended next step changes. Avoid concurrent edits to a shared progress journal.
