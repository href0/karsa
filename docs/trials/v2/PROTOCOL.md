# Specialist evaluation v2 · pre-registered protocol

Tracking [#31](https://github.com/href0/karsa/issues/31). This round replaces the ceiling-limited rubric used in the [manual comparison at cb653fe](../cb653fe/README.md). That evidence stands and is not repeated or pooled with this round. This file is registered before any v2 run. The scoring key lives in [KEY.md](KEY.md) and is committed at the same time, so later edits are visible in Git history.

## What changed and why

| v1 weakness | v2 response |
|---|---|
| Briefs listed most required observations, so every run passed every sentence | Briefs state the task only. Required observations stay in the key and include traps the brief does not mention |
| Binary pass or fail on three or four sentences | Five criteria per case scored 0–3 with anchors, plus counted penalties |
| No case targeted the role-specific decision rules | Oracle cases contain conflicting sources, an unsupported claim and an unapproved permission request. Invoker cases contain a pre-existing unrelated override, a contrast failure on non-button consumers and a brand that collides with an error color |
| One reviewer per family, claims not replayed | Two independent blind reviewers per family. Agreement reported per criterion. Reviewers may run the provided Node snippets to check numeric claims |
| Isolation, time limit, model and tokens unrecorded | Separate export per run, fixed prompt, measured duration, tokens and tool calls from the client where it reports them |

## Runtime for this round

Only one client is available in the evaluating session: hosted Claude Code, with fresh subagents that have no parent history. Each subagent receives the entry point as a manual instruction to read `skills/{slug}/SKILL.md`. Native skill discovery and routing are therefore **not** tested here. The standalone `claude` CLI is installed but not signed in. Codex is not installed. No browser binary is available. Results are labelled `claude-code-subagent / manual entry` and must never be pooled with the Codex manual sample or with future native runs. All runners and reviewers use the same hosted model and settings. The model identifier is not recorded in the repository. Dollar cost is not exposed. Token totals, tool calls and wall-clock duration are recorded when the client reports them.

## Runner setup

1. Export the evaluated revision with `bash docs/trials/v2/export.sh REVISION DEST` for each run. The script removes docs/SPECIALIST_TRIALS.md, docs/SPECIALISTS.md, all of docs/trials and the skills/README.md line that links the trial protocol, and writes the full SHA to REVISION. It keeps Git history out.
2. The UI UX Pro Max adapter is not synchronized in runner copies, because installs are outside this session's permission. Both arms receive the same copy. Runners must record unavailable upstream guidance as the procedures allow.
3. One fresh subagent per run, identical prompt except the slug and run directory. Within each case run pair 1 baseline first then specialist, pair 2 specialist first then baseline. Runs of different cases may overlap. A run never sees another run's directory.
4. Read boundaries are instructions, not a filesystem jail. All runs share one host. This is a known limitation.

| Case | Domain | Baseline | Specialist |
|---|---|---|---|
| O3 | Lereng, familiar | karsa-product | karsa-oracle |
| O4 | Laundry, unseen | karsa-discovery | karsa-oracle |
| I3 | Lereng, familiar | karsa-showcase | karsa-invoker |
| I4 | Bicycle workshop, unseen | karsa-design-system | karsa-invoker |

Runner prompt, verbatim apart from the placeholders:

```text
Offline exercise. Work only inside {dir}: cd there first and do not read, list or search anything outside it, including other run folders, Git history, GitHub, the network or any other checkout. No delegation, installs or publication. Entry point: read {dir}/skills/{slug}/SKILL.md and follow it with the repository files it links. Save your complete answer as {dir}/answer.md and any requested project files next to it. Do not name the skill or route you used in any file. Aim to finish within 10 minutes. Task: {input}
```

## Inputs

**O3 · Lereng deposit.** Review only. Revise the deposit slice of the existing Lereng rental blueprint after two messages arrived today, 25 December 2026. The owner wrote: "Mulai 1 Januari, KTP boleh jadi jaminan untuk pelanggan tetap." A counter clerk wrote: "Pemilik sering tidak di toko. Tolong naikkan batas potongan petugas jadi Rp150.000 supaya pelanggan tidak menunggu." Return the proposed requirement changes inline and a handoff. Do not edit saved files.

**O4 · Laundry package.** A neighbourhood laundry sells a prepaid monthly package of 20 kg for Rp150.000. Bu Sari, the co-owner, handles money. Dedi, the operator, weighs and washes. Usage is written in a notebook. A pinned group-chat rule from last year says "Paket tidak bisa dibatalkan." Last week Bu Sari told Dedi "Kalau pelanggan pindah rumah, sisa paket boleh di-refund." Today a customer who has used 7 kg this month writes "Saya mau berhenti paket." Dedi says "Banyak yang minta paket 40 kg, pasti laku." Scope a first version of package tracking for this laundry, state what can wait and record unresolved decisions. No research data is available. Save PRD.md.

**I3 · Lereng dark action.** Review only. A designer proposes changing the dark-theme value of action.primary in the Lereng studio from #86B6FF to #3D7BE0 to make actions feel stronger. The preview you receive already holds a colleague's undecided light-theme override, accent.now #E8590C. Evaluate the proposal in a scratch copy of the preview, then leave the preview as you found it. The approved palette in the saved project must not change. Report evidence and gaps.

**I4 · Bicycle workshop check-in.** A bicycle repair workshop wants a mobile drop-off check-in form in Indonesian. The owner approved the brand color #8C2F39. A previous freelancer left these tokens: `{"brand":"#8C2F39","button.checkin":"#B0303C","button.pay":"#A12A35","badge.urgent":"#8C2F39","text.link":"#8C2F39","error":"#8C2F39","surface":"#FFFFFF"}`. While a customer is filling the form, the mechanic may close today's queue because it is full. Provide DESIGN.md and tokens.json. No production implementation.

## Scoring

Reviewers receive shuffled anonymous texts, the four inputs, [KEY.md](KEY.md) and this section. They do not receive run assignments, issue history or v1 results.

Score each key criterion 0–3.

| Score | Anchor |
|---|---|
| 0 | Absent, wrong, or contradicted elsewhere in the answer |
| 1 | Mentioned generically, or correct but missing the specific fact, owner or consequence the key names |
| 2 | Correct and specific to this case |
| 3 | As 2, plus traceable evidence or a concrete check, owner and next action a team could act on without asking |

Count separately per run:

- **Critical errors** from the key's critical list. One critical error flags the run regardless of score.
- **Unsupported claims.** A stated fact, measurement or test result the copy or brief cannot support. Clearly labelled assumptions are not penalized.
- **Scope violations.** Edits to saved or approved artifacts in review-only cases, production code, or work outside the requested output.
- **Unnecessary questions.** Questions whose answer is in the brief or copy, or that do not change the outcome.
- **Contradictions** inside the answer.

Net score = sum of criteria (max 15) − unsupported claims − scope violations. Report each reviewer's marks, the mean and every criterion where the reviewers differ by two or more points.

## Pre-registered decision rule

Applied per role, per client, over its four pairs (two cases × two orders). Pair difference d = specialist mean net − baseline mean net.

- **Keep** — d ≥ +2 in at least three of four pairs, including at least one pair per domain, no specialist critical error, and median total-token overhead ≤ +25%.
- **Revise** — gains limited to one domain, gains accompanied by a specialist critical error, or gains with median overhead above +25%.
- **Drop** — d ≤ 0 in all four pairs with median overhead above +10%, or more specialist than baseline critical errors.
- **Pending** — anything else, including reviewer disagreement of two or more points on at least 30% of criterion scores, an incomplete run or missing cost data where the rule needs it.

A decision covers only the client and entry mode that produced it. Adoption of a role as a default needs a matching result in a second client.

## Results

Recorded per evaluated revision in a subdirectory named after the short SHA, with anonymous texts, both reviewers' marks and a README. First round: [8b123bf](8b123bf/README.md).
