# Delivery plan · 0.2 through 1.0

[Tracking issue](https://github.com/href0/karsa/issues/1) · [Live work](https://github.com/href0/karsa/issues?q=is%3Aissue+is%3Aopen) · [Session handoff](HANDOFF.md) · [Release evidence](ROADMAP.md)

This is a dependency map. GitHub issues and PRs carry live status. Version numbers group work by outcome and do not promise dates. The 0.1 baseline is already implemented.

## Choosing work

1. Respect the task selected by the user. Check its current state and linked changes first.
2. Resume the relevant unfinished branch or PR if possible. Confirm ownership and avoid overlapping edits.
3. Otherwise pick the earliest version with actionable work. Within it choose P0 first, then P1, then the lowest issue number. Check open dependencies, recent comments, assignees and actual evidence on main. Skip blocked work and record the reason.
4. For an independent parallel lane, select the next ready issue with disjoint files. Coordinate shared files explicitly.
5. When a dependency was canceled, redirected or reopened, reassess the consuming issue. Do not treat a canceled item as delivered.

| Stage | Work item | Priority | Needs |
|---|---|---|---|
| 0.2 | [#2](https://github.com/href0/karsa/issues/2) Define the studio component inventory and state matrix | P0 | — |
| 0.2 | [#3](https://github.com/href0/karsa/issues/3) Make semantic tokens the source for studio themes | P0 | #2 |
| 0.2 | [#4](https://github.com/href0/karsa/issues/4) Render the interactive component and state showcase | P0 | #2, #3 |
| 0.2 | [#5](https://github.com/href0/karsa/issues/5) Show multiple artboards on a navigable canvas | P0 | #2 |
| 0.2 | [#6](https://github.com/href0/karsa/issues/6) Inspect component properties and preview token edits | P1 | #3, #4, #5 |
| 0.2 | [#7](https://github.com/href0/karsa/issues/7) Fix keyboard, dialog and responsive behavior across the POS flow | P0 | #4, #5 |
| 0.3 | [#8](https://github.com/href0/karsa/issues/8) Complete the product, domain and architecture starter pack | P0 | #2 |
| 0.3 | [#9](https://github.com/href0/karsa/issues/9) Promote clinic booking into a second worked specification | P1 | #8 |
| 0.4 | [#10](https://github.com/href0/karsa/issues/10) Version and validate API contracts and fixtures | P0 | #8 |
| 0.4 | [#11](https://github.com/href0/karsa/issues/11) Create a reference service and shared provider tests | P0 | #10 |
| 0.4 | [#12](https://github.com/href0/karsa/issues/12) Generate a typed client and connect a frontend adapter to the mock | P0 | #10 |
| 0.4 | [#13](https://github.com/href0/karsa/issues/13) Run the same checkout journey against mock and provider | P0 | #11, #12 |
| 0.5 | [#14](https://github.com/href0/karsa/issues/14) Validate traceability and report change impact | P0 | #9, #10 |
| 0.5 | [#15](https://github.com/href0/karsa/issues/15) Rehearse a breaking requirement change from brief to review | P1 | #13, #14 |
| 0.6 | [#16](https://github.com/href0/karsa/issues/16) Package independent frontend, backend and QA assignments | P0 | #13, #14 |
| 0.6 | [#17](https://github.com/href0/karsa/issues/17) Test session recovery with stale and interrupted work | P0 | #16 |
| 0.7 | [#18](https://github.com/href0/karsa/issues/18) Scaffold a project safely with a minimal CLI | P0 | #8, #10, #17 |
| 0.7 | [#19](https://github.com/href0/karsa/issues/19) Document and test portable coding-agent integrations | P1 | #18 |
| 0.8 | [#20](https://github.com/href0/karsa/issues/20) Build a searchable gallery and complete the expense example | P1 | #7, #9, #14 |
| 0.9 | [#21](https://github.com/href0/karsa/issues/21) Automate regression checks and rehearse upgrades | P0 | #6, #7, #15, #19, #20 |
| 1.0 | [#22](https://github.com/href0/karsa/issues/22) Decide licensing and document contribution boundaries | P0 | — |
| 1.0 | [#23](https://github.com/href0/karsa/issues/23) Review the stable release candidate and migration guide | P0 | #21, #22 |

## Target reference

[Lereng](../examples/lereng/README.md) shows the intended result of this plan as one working page. Use it to judge direction. It delivers none of the items below, because they concern reusable tooling and the Raka studio.

| Shown in Lereng | Related work |
|---|---|
| Several artboards on one canvas with keyboard control | #5, #7 |
| Component states, semantic tokens and live edits | #2, #3, #4, #6 |
| Contract examples checked against schemas | #10 |
| Impact of one rule across screens, operations and tests | #14 |
| Work packages per lane | #16 |
| Brief, rules, contract and tests on the same canvas | [#27](https://github.com/href0/karsa/issues/27), see [`studio/`](../studio/README.md) |
| Two clients sharing one in-page mock | [#25](https://github.com/href0/karsa/issues/25), see [ADR-008](DECISIONS.md) |

## Proposed order after the shared studio

The table above is still in force. It places the CLI (#18) behind the reference service, typed client, traceability and session recovery, and most of stage 0.2 improves the Raka studio only. The owner stated on 25 December 2026 that the toolkit comes first and Raka is an example. This is the change to make once the owner agrees to edit the issues.

| Item | Now | Proposed | Reason |
|---|---|---|---|
| [#27](https://github.com/href0/karsa/issues/27) Shared canvas | Outside the table | 0.4, P0, needs #8 | Delivered in part by [`studio/`](../studio/README.md). The CLI copies it |
| #18 Minimal CLI | 0.7, needs #8, #10, #17 | 0.4, P0, needs #8, #10, #27 | Copying templates and the studio does not depend on session recovery |
| #19 Agent integrations | 0.7 | 0.5, still needs #18 | Follows the CLI |
| #14 Traceability check | 0.5 | Unchanged | The studio already lists unknown and unlinked IDs. #14 adds change impact and runs without a canvas |
| #4, #6, #7 Raka studio | 0.2 | 0.8, with the same dependencies | They improve one example. Decide first whether Raka moves to the shared studio |
| #17 Session recovery | 0.6 | Unchanged | No longer holds the CLI |

Edits needed together: [plan.json](plan.json), the table above, the title, priority and dependency line of #18 and #27, the title of #4, #6, #7 and #19, and the checklist in #1. Until then `python3 scripts/next.py --live` reports the table above.

## Parallel delivery

- After #2 the token work (#3), viewport work (#5) and modeling work (#8) can be planned independently. Agree on studio file boundaries before editing #3 and #5 in parallel.
- After #10 freeze the contract SHA. Backend (#11) owns provider and test harness. Frontend (#12) owns generated types and the adapter. Both use the same fixture. QA (#13) compares the results after both lanes finish.
- #22 can run alongside engineering. Inventory can start now. The choice is recorded in ADR-006 of the [decision log](DECISIONS.md).

## Status and evidence

| Condition | Evidence |
|---|---|
| Candidate | Open issue, dependencies completed, no current blocker |
| In progress | Linked branch or checkpoint naming the active change |
| Review | Open PR with verification notes |
| Blocked | Specific dependency or unanswered question in the latest checkpoint |
| Delivered | Merged change on main and acceptance evidence, or documented decision |

An issue number in the table is a pointer, never an assertion of status. Read the current thread. If using a board, link the existing issues so each task has a single discussion.

## Optional local helper

Run `python3 scripts/next.py` to validate the plan without network access. Run `python3 scripts/next.py --live` with an authenticated GitHub CLI for candidates. The helper evaluates dependency closure only. It cannot infer ownership, pending decisions, acceptance evidence or overlapping PRs. Review those manually. With the GitHub connector, inspect the same issues and PRs directly.

When changing scope, update [the machine-readable map](plan.json), this table, the issue dependency lines and the tracking checklist together. Use [the issue template](../.github/ISSUE_TEMPLATE/work-item.md) and [PR template](../.github/pull_request_template.md).
