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
| 0.2 | [#5](https://github.com/href0/karsa/issues/5) Show multiple artboards on a navigable canvas | P0 | #2 |
| 0.3 | [#8](https://github.com/href0/karsa/issues/8) Complete the product, domain and architecture starter pack | P0 | #2 |
| 0.3 | [#9](https://github.com/href0/karsa/issues/9) Promote clinic booking into a second worked specification | P1 | #8 |
| 0.3 | [#18](https://github.com/href0/karsa/issues/18) Scaffold a project safely with a minimal CLI | P0 | #8, #10 |
| 0.3 | [#27](https://github.com/href0/karsa/issues/27) Connect product rules, screens, contracts and tests on one canvas | P0 | #8 |
| 0.4 | [#10](https://github.com/href0/karsa/issues/10) Version and validate API contracts and fixtures | P0 | #8 |
| 0.4 | [#11](https://github.com/href0/karsa/issues/11) Create a reference service and shared provider tests | P0 | #10 |
| 0.4 | [#12](https://github.com/href0/karsa/issues/12) Generate a typed client and connect a frontend adapter to the mock | P0 | #10 |
| 0.4 | [#13](https://github.com/href0/karsa/issues/13) Run the same checkout journey against mock and provider | P0 | #11, #12 |
| 0.5 | [#14](https://github.com/href0/karsa/issues/14) Validate traceability and report change impact | P0 | #9, #10 |
| 0.5 | [#19](https://github.com/href0/karsa/issues/19) Document and test portable coding-agent integrations | P1 | #18 |
| 0.6 | [#16](https://github.com/href0/karsa/issues/16) Package independent frontend, backend and QA assignments | P0 | #13, #14 |
| 0.6 | [#15](https://github.com/href0/karsa/issues/15) Rehearse a breaking requirement change from brief to review | P1 | #14, #16 |
| 0.6 | [#17](https://github.com/href0/karsa/issues/17) Test session recovery with stale and interrupted work | P0 | #16 |
| 0.8 | [#4](https://github.com/href0/karsa/issues/4) Render the interactive component and state showcase | P0 | #2, #3 |
| 0.8 | [#6](https://github.com/href0/karsa/issues/6) Inspect component properties and preview token edits | P1 | #3, #4, #5 |
| 0.8 | [#7](https://github.com/href0/karsa/issues/7) Fix keyboard, dialog and responsive behavior in the shared studio | P0 | #4, #5 |
| 0.8 | [#20](https://github.com/href0/karsa/issues/20) Build a searchable gallery and complete the expense example | P1 | #7, #9, #14 |
| 0.9 | [#21](https://github.com/href0/karsa/issues/21) Automate regression checks and rehearse upgrades | P0 | #6, #7, #19, #20 |
| 1.0 | [#22](https://github.com/href0/karsa/issues/22) Decide licensing and document contribution boundaries | P0 | — |
| 1.0 | [#23](https://github.com/href0/karsa/issues/23) Review the stable release candidate and migration guide | P0 | #16, #17, #21, #22 |

## Assistant foundation and consultation

Current owner-approved dependency chain under [#86](https://github.com/href0/karsa/issues/86): [#91](https://github.com/href0/karsa/issues/91), [#92](https://github.com/href0/karsa/issues/92) and [#93](https://github.com/href0/karsa/issues/93) design accepted; [#95](https://github.com/href0/karsa/issues/95) foundation first. After #95 lands, [#87](https://github.com/href0/karsa/issues/87) intake; then [#89](https://github.com/href0/karsa/issues/89) visual/behavior review and [#88](https://github.com/href0/karsa/issues/88) evidence (sequential preference #89 then #88; parallel only with authorization and disjoint files); [#90](https://github.com/href0/karsa/issues/90) integrates portable output. No milestone change. #94 is optional, #80 deferred. Deterministic checks only per issue; integrated AI validation requires separate owner authorization after integration. See ADR-023. Historical release plan below remains intact; follow current explicit scope.

## Focus until 1.0

The owner decided on 25 December 2026 that the remaining work has to prove Karsa on a new project, from a short brief to work packages that others can start from. Examples are not refined for their own sake.

1. **Cold trial.** A fresh agent takes a short brief in a new domain through the command line, the templates and the skills. It does not open the examples or this repository. Where it gets stuck decides what is fixed next. The trial is the evidence for #16.
2. **#16, then #15, then #17, on the same trial project.** #16 freezes a contract and splits the work. #15 changes one rule of that project. #17 can use this change as its case of a contract that moved. #17 needs only #16, so it can start earlier with another case.
3. **#21 runs the checks that exist on pull requests.** It no longer waits for #15.
4. **#23 needs #16 and #17.** Its criteria already ask for a parallel delivery, and a new contributor who can continue without a transcript is the promise in [the vision](VISION.md). #15 does not hold back a release.

**Frozen.** Raka, Lereng, Rantang, clinic booking and expenses. So are the typed client, the provider tests, the journeys and Raka's reference service, which only Raka uses so far. They stay, and their checks keep running. Change them only when a fault blocks the toolkit, or when the trial shows that a new project needs more. A new project can leave the three tools out until it has a server.

## Target reference

[Lereng](../examples/lereng/README.md) shows the intended result of this plan as one working page. Use it to judge direction. It does not deliver the items below by itself, because they concern reusable tooling. #4, #6 and #7 are built in the shared [studio](../studio/README.md) and shown on Lereng.

| Shown in Lereng | Related work |
|---|---|
| Several artboards on one canvas with keyboard control | #5, #7 |
| Component states, semantic tokens and live edits | #2, #3, #4, #6 |
| Contract examples checked against schemas | #10 |
| Impact of one rule across screens, operations and tests | #14 |
| Work packages per lane | #16 |
| Brief, rules, contract and tests on the same canvas | [#27](https://github.com/href0/karsa/issues/27), see [`studio/`](../studio/README.md) |
| Two clients sharing one in-page mock | [#25](https://github.com/href0/karsa/issues/25), see [ADR-008](DECISIONS.md) |

## Why the CLI comes before later stages

The owner stated on 25 December 2026 that the toolkit comes first and Raka is an example. The owner agreed to this order on the same day.

- #27 and #18 are in 0.3. A new project needs the templates, the [studio](../studio/README.md) and a command that copies them. #18 also needs #10, which is delivered. It no longer waits for session recovery (#17). It does not wait for the rest of #27, because the studio folder it copies is already there.
- #4, #6 and #7 are in 0.8 with their old dependencies. A new project can start without them. They improve the shared studio, with Lereng as the reference and Rantang as the second project. The owner moved them there on the same day. Before that they were about the older Raka studio, which stays as it is.
- #19 follows the CLI in 0.5. There is no 0.7 stage any more.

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
